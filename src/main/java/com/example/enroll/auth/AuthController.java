package com.example.enroll.auth;

import com.example.enroll.user.AppUser;
import com.example.enroll.user.Role;
import com.example.enroll.user.UserRepository;
import jakarta.validation.Valid;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
@Profile("!defaults")
public class AuthController {

    public record TokenResponse(String token, String tokenType, long expiresIn) { }
    public record Registered(Long id, String username, Role role) { }

    private final AuthenticationManager authenticationManager;
    private final TokenService tokens;
    private final UserRepository users;
    private final PasswordEncoder encoder;

    public AuthController(AuthenticationManager authenticationManager, TokenService tokens,
                          UserRepository users, PasswordEncoder encoder) {
        this.authenticationManager = authenticationManager;
        this.tokens = tokens;
        this.users = users;
        this.encoder = encoder;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public Registered register(@Valid @RequestBody RegisterRequest request) {
        if (users.existsByUsername(request.username())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Username already taken");
        }
        AppUser user = users.save(
                new AppUser(request.username(), encoder.encode(request.password()),
                        Role.STUDENT));
        return new Registered(user.getId(), user.getUsername(), user.getRole());
    }

    @PostMapping("/login")
    public TokenResponse login(@Valid @RequestBody LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(
                        request.username(), request.password()));
        return new TokenResponse(
                tokens.issue(authentication), "Bearer", tokens.ttlSeconds());
    }
}
