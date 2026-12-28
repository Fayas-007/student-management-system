package com.fayas.backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.http.HttpStatus;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

@Configuration
public class SecurityConfig {

        private final JwtAuthenticationFilter jwtAuthenticationFilter;
        private final DemoAccountFilter demoAccountFilter;

        public SecurityConfig(
                        JwtAuthenticationFilter jwtAuthenticationFilter,
                        DemoAccountFilter demoAccountFilter) {

                this.jwtAuthenticationFilter = jwtAuthenticationFilter;
                this.demoAccountFilter = demoAccountFilter;
        }

        @Bean
        public PasswordEncoder passwordEncoder() {
                return new BCryptPasswordEncoder();
        }

        @Bean
        public SecurityFilterChain securityFilterChain(
                        HttpSecurity http) throws Exception {

                http
                                .csrf(csrf -> csrf.disable())

                                .cors(cors -> {
                                })
                                .exceptionHandling(ex -> ex
                                                // Not logged in (or bad token): 401, so the frontend refreshes the
                                                // token.
                                                .authenticationEntryPoint(
                                                                new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED))
                                                // Logged in but not allowed: 403. We write it ourselves instead of
                                                // response.sendError(), because sendError forwards to /error, which is
                                                // protected, and that turned every 403 into a 401.
                                                .accessDeniedHandler((request, response, accessDeniedException) -> {
                                                        response.setStatus(HttpStatus.FORBIDDEN.value());
                                                        response.setContentType("application/json");
                                                        response.getWriter().write(
                                                                        "{\"status\":403,\"error\":\"Forbidden\",\"message\":\"Access denied\"}");
                                                }))
                                .authorizeHttpRequests(auth -> auth

                                                // ====================================================
                                                // OPTIONS / CORS
                                                // ====================================================

                                                .requestMatchers(
                                                                HttpMethod.OPTIONS,
                                                                "/**")
                                                .permitAll()

                                                // ====================================================
                                                // AUTHENTICATION
                                                // ====================================================

                                                // Public: login, refresh, logout. There is no sign-up: the office adds people.
                                                .requestMatchers(
                                                                "/api/health",
                                                                "/api/auth/login",
                                                                "/api/auth/refresh",
                                                                "/api/auth/logout",
                                                                "/api/auth/google",
                                                                "/api/auth/verify-email",
                                                                "/api/auth/resend-code",
                                                                "/api/auth/forgot-password",
                                                                "/api/auth/reset-password")
                                                .permitAll()

                                                // Requires a valid authenticated user/JWT.
                                                .requestMatchers(
                                                                "/api/auth/me",
                                                                "/api/auth/change-password")
                                                .authenticated()

                                                // ====================================================
                                                // USERS
                                                // ====================================================

                                                .requestMatchers(
                                                                "/api/users/**",
                                                                "/api/stats")
                                                .hasRole("ADMIN")

                                                // ====================================================
                                                // DEPARTMENTS
                                                // ====================================================

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/departments/**")
                                                .hasAnyRole(
                                                                "ADMIN",
                                                                "TEACHER",
                                                                "STUDENT")

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/departments/**")
                                                .hasRole("ADMIN")

                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/departments/**")
                                                .hasRole("ADMIN")

                                                .requestMatchers(
                                                                HttpMethod.DELETE,
                                                                "/api/departments/**")
                                                .hasRole("ADMIN")

                                                // ====================================================
                                                // COURSES
                                                // ====================================================

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/courses/**")
                                                .hasAnyRole(
                                                                "ADMIN",
                                                                "TEACHER",
                                                                "STUDENT")

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/courses/**")
                                                .hasRole("ADMIN")

                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/courses/**")
                                                .hasRole("ADMIN")

                                                .requestMatchers(
                                                                HttpMethod.DELETE,
                                                                "/api/courses/**")
                                                .hasRole("ADMIN")

                                                // ====================================================
                                                // ENROLLMENTS
                                                // ====================================================

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/enrollments/**")
                                                .hasAnyRole(
                                                                "ADMIN",
                                                                "TEACHER",
                                                                "STUDENT")

                                                .requestMatchers(
                                                                HttpMethod.POST,
                                                                "/api/enrollments",
                                                                "/api/enrollments/**")
                                                .hasRole("ADMIN")

                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/enrollments/**")
                                                .hasRole("ADMIN")

                                                .requestMatchers(
                                                                HttpMethod.DELETE,
                                                                "/api/enrollments/**")
                                                .hasRole("ADMIN")
                                                // TEACHERS: a teacher reads their own profile, the rest is admin only
                                                .requestMatchers(HttpMethod.GET, "/api/teachers/me")
                                                .hasRole("TEACHER")

                                                .requestMatchers("/api/teachers/**")
                                                .hasRole("ADMIN")

                                                // PROGRAMS (with their curriculum) AND TERMS: everyone reads, admin changes
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/programs/**",
                                                                "/api/terms/**")
                                                .hasAnyRole("ADMIN", "TEACHER", "STUDENT")

                                                // BATCHES: staff read, admin changes
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/batches/**")
                                                .hasAnyRole("ADMIN", "TEACHER")

                                                .requestMatchers(
                                                                "/api/programs/**",
                                                                "/api/batches/**",
                                                                "/api/terms/**")
                                                .hasRole("ADMIN")

                                                // OFFERINGS: students see their own, staff list, admin changes
                                                .requestMatchers("/api/offerings/mine")
                                                .hasRole("STUDENT")

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/offerings",
                                                                "/api/offerings/**")
                                                .hasAnyRole("ADMIN", "TEACHER")

                                                .requestMatchers(
                                                                "/api/offerings",
                                                                "/api/offerings/**")
                                                .hasRole("ADMIN")

                                                // ====================================================
                                                // ASSIGNMENTS AND SUBMISSIONS
                                                // ====================================================

                                                // Whose offering or enrollment it is gets checked in CourseworkAccess.
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/assignments/*/submissions")
                                                .hasAnyRole("ADMIN", "TEACHER")

                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/assignments/*/submission")
                                                .hasRole("STUDENT")

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/assignments",
                                                                "/api/assignments/**")
                                                .hasAnyRole("ADMIN", "TEACHER", "STUDENT")

                                                .requestMatchers(
                                                                "/api/assignments",
                                                                "/api/assignments/**")
                                                .hasAnyRole("ADMIN", "TEACHER")

                                                // Marks and feedback.
                                                .requestMatchers("/api/submissions/**")
                                                .hasAnyRole("ADMIN", "TEACHER")

                                                // ====================================================
                                                // EXAMS AND RESULTS
                                                // ====================================================

                                                // A student sees only their own published results.
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/results/mine")
                                                .hasRole("STUDENT")

                                                // Whose offering it is gets checked in CourseworkAccess.
                                                .requestMatchers(
                                                                "/api/assessments",
                                                                "/api/assessments/**",
                                                                "/api/results/**")
                                                .hasAnyRole("ADMIN", "TEACHER")

                                                // Uploaded files: FileService checks who may download which file.
                                                .requestMatchers("/api/files/**")
                                                .authenticated()

                                                // ====================================================
                                                // ANNOUNCEMENTS AND NOTIFICATIONS
                                                // ====================================================

                                                // AnnouncementService checks for whom an announcement is, and who may change it.
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/announcements/**")
                                                .hasAnyRole("ADMIN", "TEACHER", "STUDENT")

                                                .requestMatchers("/api/announcements/**")
                                                .hasAnyRole("ADMIN", "TEACHER")

                                                // Everyone has their own list.
                                                .requestMatchers("/api/notifications/**")
                                                .authenticated()

                                                // ====================================================
                                                // STUDENT SELF-SERVICE
                                                // ====================================================

                                                .requestMatchers(
                                                                "/api/students/me",
                                                                "/api/students/me/courses")
                                                .hasRole("STUDENT")

                                                // ====================================================
                                                // STUDENT MANAGEMENT
                                                // ====================================================

                                                // Reading the student list / one student: staff only.
                                                // Students use /api/students/me instead (rule above).
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/students",
                                                                "/api/students/**")
                                                .hasAnyRole("ADMIN", "TEACHER")

                                                // Creating, changing or deleting students: ADMIN only.
                                                .requestMatchers(
                                                                "/api/students",
                                                                "/api/students/**")
                                                .hasRole("ADMIN")

                                                // ====================================================
                                                // EVERYTHING ELSE
                                                // ====================================================

                                                .anyRequest().authenticated())

                                .addFilterBefore(
                                                jwtAuthenticationFilter,
                                                UsernamePasswordAuthenticationFilter.class)
                                .addFilterAfter(
                                                demoAccountFilter,
                                                JwtAuthenticationFilter.class);

                return http.build();
        }
}