package com.example.enroll.config;

import java.util.List;
import java.util.Map;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Second chain, only with profile "oauth": browser login with GitHub, session based.
 * It matches only the login URLs, so the stateless API chain keeps everything else.
 */
@Configuration
@Profile("oauth")
public class OAuthLoginConfig {

    @Bean
    @Order(1)
    SecurityFilterChain oauthChain(HttpSecurity http) throws Exception {
        http
            .securityMatcher("/oauth2/**", "/login/**", "/welcome")
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/welcome").authenticated()
                .anyRequest().permitAll())
            .oauth2Login(login -> login
                .defaultSuccessUrl("/welcome", true)
                .userInfoEndpoint(info -> info
                    .userAuthoritiesMapper(authorities -> List.of(
                            new SimpleGrantedAuthority("ROLE_STUDENT")))))
            .csrf(csrf -> csrf.spa());
        return http.build();
    }

    @RestController
    @Profile("oauth")
    static class WelcomeController {

        @GetMapping("/welcome")
        Map<String, Object> welcome(@AuthenticationPrincipal OAuth2User user) {
            return Map.of("name", user.getName(), "authorities", user.getAuthorities().toString());
        }
    }
}
