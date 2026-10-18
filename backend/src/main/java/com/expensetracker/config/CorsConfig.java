package com.expensetracker.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * CORS CONFIGURATION
 *
 * Problem: Our React app runs on http://localhost:5173
 *          Our Spring API runs on http://localhost:8080
 *
 * Browsers enforce the "Same-Origin Policy" — by default they BLOCK
 * JavaScript from making HTTP requests to a different origin (different
 * port counts as different origin).
 *
 * Solution: We tell Spring to send CORS headers in every response,
 * which tells the browser "yes, this cross-origin request is allowed."
 *
 * @Configuration → Spring will read this class at startup and register
 *                  the CORS settings globally.
 */
@Configuration
public class CorsConfig implements WebMvcConfigurer {

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry
            // Apply this CORS rule to ALL endpoints (/**)
            .addMapping("/api/**")

            // Allow requests only from our React dev server.
            // In production you'd put your real domain here.
            .allowedOrigins("http://localhost:5173")

            // Allow these HTTP methods
            .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")

            // Allow all headers (Content-Type, Authorization, etc.)
            .allowedHeaders("*")

            // Allow cookies / credentials to be included (optional here)
            .allowCredentials(true)

            // How long (seconds) the browser can cache the CORS preflight response
            .maxAge(3600);
    }
}
