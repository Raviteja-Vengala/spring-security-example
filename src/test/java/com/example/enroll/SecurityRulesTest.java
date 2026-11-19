package com.example.enroll;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

/** One test per cell of the endpoint table: who may call what, and what they get back. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class SecurityRulesTest {

    enum Who {
        ANONYMOUS(null, null), STUDENT("asha", "STUDENT"), OWNER("meera", "INSTRUCTOR"),
        OTHER_INSTRUCTOR("kiran", "INSTRUCTOR"), ADMIN("admin", "ADMIN");

        final String username;
        final String role;

        Who(String username, String role) {
            this.username = username;
            this.role = role;
        }
    }

    record Row(HttpMethod method, String path, String body,
               int anonymous, int student, int owner, int other, int admin) {
        int expected(Who who) {
            return switch (who) {
                case ANONYMOUS -> anonymous;
                case STUDENT -> student;
                case OWNER -> owner;
                case OTHER_INSTRUCTOR -> other;
                case ADMIN -> admin;
            };
        }
    }

    static final String REGISTER = "{\"username\":\"newbie\",\"password\":\"newbie-pass-1\"}";
    static final String LOGIN = "{\"username\":\"asha\",\"password\":\"asha-dev-pw\"}";
    static final String TITLE = "{\"title\":\"New title\"}";
    static final String ROLE = "{\"role\":\"STUDENT\"}";

    // Course 1 and 2 belong to meera, course 3 to kiran. asha is enrolled in course 1.
    static final List<Row> TABLE = List.of(
        new Row(HttpMethod.POST, "/api/auth/register", REGISTER, 201, 201, 201, 201, 201),
        new Row(HttpMethod.POST, "/api/auth/login", LOGIN, 200, 200, 200, 200, 200),
        new Row(HttpMethod.GET, "/api/courses", null, 200, 200, 200, 200, 200),
        new Row(HttpMethod.GET, "/api/courses/1", null, 401, 200, 200, 200, 200),
        new Row(HttpMethod.GET, "/api/me", null, 401, 200, 200, 200, 200),
        new Row(HttpMethod.POST, "/api/courses", TITLE, 401, 403, 201, 201, 201),
        new Row(HttpMethod.PUT, "/api/courses/1", TITLE, 401, 403, 200, 403, 200),
        new Row(HttpMethod.DELETE, "/api/courses/1", null, 401, 403, 403, 403, 204),
        new Row(HttpMethod.POST, "/api/courses/2/enrollments", null, 401, 201, 403, 403, 403),
        new Row(HttpMethod.DELETE, "/api/courses/1/enrollments/me", null, 401, 204, 403, 403, 403),
        new Row(HttpMethod.GET, "/api/me/enrollments", null, 401, 200, 403, 403, 403),
        new Row(HttpMethod.GET, "/api/courses/1/enrollments", null, 401, 403, 200, 403, 200),
        new Row(HttpMethod.GET, "/api/admin/users", null, 401, 403, 403, 403, 200),
        new Row(HttpMethod.PUT, "/api/admin/users/1/role", ROLE, 401, 403, 403, 403, 200));

    static Stream<Arguments> cells() {
        return TABLE.stream().flatMap(row -> Stream.of(Who.values())
                .map(who -> Arguments.of(row, who)));
    }

    @Autowired
    MockMvc mvc;

    @ParameterizedTest(name = "{0} as {1}")
    @MethodSource("cells")
    void endpointTable(Row row, Who who) throws Exception {
        MockHttpServletRequestBuilder req = request(row.method(), row.path());
        if (row.body() != null) {
            req.contentType(MediaType.APPLICATION_JSON).content(row.body());
        }
        if (who != Who.ANONYMOUS) {
            req.with(jwt().jwt(token -> token.subject(who.username))
                    .authorities(new SimpleGrantedAuthority("ROLE_" + who.role)));
        }
        mvc.perform(req).andExpect(status().is(row.expected(who)));
    }
}
