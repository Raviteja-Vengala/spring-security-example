package com.example.enroll.admin;

import com.example.enroll.user.AppUser;
import com.example.enroll.user.Role;
import com.example.enroll.user.UserRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    public record UserView(Long id, String username, Role role) {
        static UserView of(AppUser user) {
            return new UserView(user.getId(), user.getUsername(), user.getRole());
        }
    }

    public record RoleRequest(Role role) { }

    private final UserRepository users;

    public AdminController(UserRepository users) {
        this.users = users;
    }

    @GetMapping
    public List<UserView> list() {
        return users.findAll().stream().map(UserView::of).toList();
    }

    @PutMapping("/{id}/role")
    @Transactional
    public UserView changeRole(@PathVariable Long id, @RequestBody RoleRequest request) {
        if (request.role() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "role is required");
        }
        AppUser user = users.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        user.setRole(request.role());
        return UserView.of(user);
    }
}
