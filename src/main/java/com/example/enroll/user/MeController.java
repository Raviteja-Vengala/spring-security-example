package com.example.enroll.user;

import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class MeController {

    public record Me(String username, List<String> authorities) { }

    @GetMapping("/api/me")
    public Me me(Authentication authentication) {
        List<String> authorities = authentication.getAuthorities().stream()
                .map(a -> a.getAuthority()).sorted().toList();
        return new Me(authentication.getName(), authorities);
    }
}
