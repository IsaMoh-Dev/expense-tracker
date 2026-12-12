package com.expensetracker;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ExpenseTrackerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void fullEndToEndWorkflow_authTransactionsBudgetsRecurringAndIsolation() throws Exception {
        // 1. Unauthenticated requests must fail with 401
        mockMvc.perform(get("/api/analytics/overview"))
                .andExpect(status().isUnauthorized());

        // 2. Register User A
        String registerPayloadA = """
                {
                  "fullName": "Alice Morgan",
                  "email": "alice@example.com",
                  "password": "Password123!",
                  "currency": "USD"
                }
                """;
        MvcResult regResA = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerPayloadA))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.email").value("alice@example.com"))
                .andReturn();

        String tokenA = objectMapper.readTree(regResA.getResponse().getContentAsString()).get("token").asText();

        // 3. Verify default categories and accounts were bootstrapped for Alice
        MvcResult catRes = mockMvc.perform(get("/api/categories")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(8))))
                .andReturn();
        JsonNode categories = objectMapper.readTree(catRes.getResponse().getContentAsString());

        Long expenseCatId = null;
        Long incomeCatId = null;
        for (JsonNode c : categories) {
            if ("EXPENSE".equals(c.get("type").asText()) && expenseCatId == null) {
                expenseCatId = c.get("id").asLong();
            }
            if ("INCOME".equals(c.get("type").asText()) && incomeCatId == null) {
                incomeCatId = c.get("id").asLong();
            }
        }

        MvcResult accRes = mockMvc.perform(get("/api/accounts")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andReturn();
        Long accountId = objectMapper.readTree(accRes.getResponse().getContentAsString()).get(0).get("id").asLong();

        LocalDate today = LocalDate.now();

        // 4. Create an income (+2000) and an expense (-250) and verify account balance becomes 1750
        String incomeTx = """
                {
                  "type": "INCOME",
                  "amount": 2000.00,
                  "description": "Consulting Retainer",
                  "merchant": "Client Corp",
                  "date": "%s",
                  "categoryId": %d,
                  "accountId": %d
                }
                """.formatted(today, incomeCatId, accountId);

        mockMvc.perform(post("/api/transactions")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(incomeTx))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.type").value("INCOME"));

        String expenseTx = """
                {
                  "type": "EXPENSE",
                  "amount": 250.00,
                  "description": "Weekly Grocery Order",
                  "merchant": "Whole Foods",
                  "date": "%s",
                  "categoryId": %d,
                  "accountId": %d
                }
                """.formatted(today, expenseCatId, accountId);

        MvcResult expRes = mockMvc.perform(post("/api/transactions")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(expenseTx))
                .andExpect(status().isCreated())
                .andReturn();
        Long txId = objectMapper.readTree(expRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(get("/api/accounts")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].balance").value(1750.00));

        // 5. Create a monthly budget of 300 on expenseCatId (spent 250 = 83.3% -> WARNING)
        String budgetPayload = """
                {
                  "categoryId": %d,
                  "amountLimit": 300.00,
                  "month": %d,
                  "year": %d,
                  "alertThresholdPct": 80
                }
                """.formatted(expenseCatId, today.getMonthValue(), today.getYear());

        mockMvc.perform(post("/api/budgets")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(budgetPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.spentAmount").value(250.00))
                .andExpect(jsonPath("$.status").value("WARNING"));

        // 6. Create & run-now a recurring expense (100.00) -> balance becomes 1650.00
        String recurringPayload = """
                {
                  "type": "EXPENSE",
                  "amount": 100.00,
                  "description": "Cloud Server Hosting",
                  "merchant": "AWS",
                  "frequency": "MONTHLY",
                  "nextRunDate": "%s",
                  "categoryId": %d,
                  "accountId": %d
                }
                """.formatted(today, expenseCatId, accountId);

        MvcResult recRes = mockMvc.perform(post("/api/recurring")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(recurringPayload))
                .andExpect(status().isCreated())
                .andReturn();
        Long recId = objectMapper.readTree(recRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/recurring/" + recId + "/run-now")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk());

        // 7. Verify Analytics overview reflects 2000 income, 350 expense, 1650 net savings & balance
        mockMvc.perform(get("/api/analytics/overview")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalBalance").value(1650.00))
                .andExpect(jsonPath("$.periodIncome").value(2000.00))
                .andExpect(jsonPath("$.periodExpense").value(350.00))
                .andExpect(jsonPath("$.netSavings").value(1650.00))
                .andExpect(jsonPath("$.monthlyCashflow", hasSize(12)))
                .andExpect(jsonPath("$.budgetHealth[0].status").value("EXCEEDED"));

        // 8. Export CSV
        mockMvc.perform(get("/api/transactions/export/csv")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Consulting Retainer")));

        // 9. Register User B and verify isolation (User B cannot fetch Alice's transaction)
        String registerPayloadB = """
                {
                  "fullName": "Bob Smith",
                  "email": "bob@example.com",
                  "password": "Password123!"
                }
                """;
        MvcResult regResB = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerPayloadB))
                .andExpect(status().isCreated())
                .andReturn();
        String tokenB = objectMapper.readTree(regResB.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(get("/api/transactions/" + txId)
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());
    }
}
