package com.expensetracker;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * ENTRY POINT of the Spring Boot application.
 *
 * @SpringBootApplication is a convenience annotation that combines:
 *   - @Configuration       → marks this class as a source of bean definitions
 *   - @EnableAutoConfiguration → tells Spring Boot to auto-configure based on
 *                                 the JARs on the classpath (e.g. sees PostgreSQL
 *                                 driver → configures a DataSource automatically)
 *   - @ComponentScan       → scans this package and sub-packages for Spring
 *                            components (@Service, @Repository, @Controller, etc.)
 *
 * When you run this class, Spring Boot:
 *  1. Starts an embedded Tomcat server on port 8080
 *  2. Connects to PostgreSQL using application.properties settings
 *  3. Scans all packages for Spring-managed classes
 *  4. Makes the REST API ready to receive requests
 */
@SpringBootApplication
public class ExpenseTrackerApplication {

    public static void main(String[] args) {
        // SpringApplication.run() bootstraps the entire application
        SpringApplication.run(ExpenseTrackerApplication.class, args);
    }
}
