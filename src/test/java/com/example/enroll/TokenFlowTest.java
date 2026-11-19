package com.example.enroll;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.example.enroll.auth.TokenService;
import com.jayway.jsonpath.JsonPath;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

/** Real tokens from POST /api/auth/login, validated by the real resource server. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class TokenFlowTest {

    @Autowired MockMvc mvc;
    @Autowired JwtEncoder encoder;

    String login(String username, String password) throws Exception {
        String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"%s\",\"password\":\"%s\"}".formatted(username, password)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.token");
    }

    String bearer(String token) {
        return "Bearer " + token;
    }

    String token(JwtEncoder with, Instant issuedAt, Instant expiresAt, String issuer) {
        JwtClaimsSet claims = JwtClaimsSet.builder().issuer(issuer).subject("admin")
                .issuedAt(issuedAt).expiresAt(expiresAt).claim("roles", List.of("ADMIN")).build();
        return with.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();
    }

    @Test
    void loginReturnsATokenThatWorks() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"meera\",\"password\":\"meera-dev-pw\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token", notNullValue()))
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.expiresIn").value(900));

        mvc.perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, bearer(login("meera", "meera-dev-pw"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("meera"))
                .andExpect(jsonPath("$.authorities", hasItem("ROLE_INSTRUCTOR")));
    }

    @Test
    void tokenCarriesTheRoleSoRoleRulesApply() throws Exception {
        String student = bearer(login("asha", "asha-dev-pw"));
        mvc.perform(get("/api/admin/users").header(HttpHeaders.AUTHORIZATION, student))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
        String admin = bearer(login("admin", "admin-dev-pw"));
        mvc.perform(get("/api/admin/users").header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(5));
    }

    @Test
    void ownershipHoldsWithRealTokens() throws Exception {
        String meera = bearer(login("meera", "meera-dev-pw"));
        String body = "{\"title\":\"Renamed\"}";
        mvc.perform(put("/api/courses/3")
                        .header(HttpHeaders.AUTHORIZATION, meera).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());
        mvc.perform(put("/api/courses/1")
                        .header(HttpHeaders.AUTHORIZATION, meera).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Renamed"));
    }

    @Test
    void wrongPasswordIsA401WithJson() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"asha\",\"password\":\"nope\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void registeredUserCanLogInAsStudent() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"newbie\",\"password\":\"newbie-pass-1\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("STUDENT"))
                .andExpect(jsonPath("$.password").doesNotExist());
        mvc.perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, bearer(login("newbie", "newbie-pass-1"))))
                .andExpect(jsonPath("$.authorities", hasItem("ROLE_STUDENT")));
    }

    @Test
    void duplicateAndInvalidRegistrationsAreRejected() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"asha\",\"password\":\"whatever-123\"}"))
                .andExpect(status().isConflict());
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"ab\",\"password\":\"short\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void noTokenIs401WithBearerChallenge() throws Exception {
        mvc.perform(get("/api/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string(HttpHeaders.WWW_AUTHENTICATE, containsString("Bearer")))
                .andExpect(jsonPath("$.error").value("Unauthorized"));
    }

    @Test
    void expiredTokenIs401() throws Exception {
        Instant now = Instant.now();
        String expired = token(encoder, now.minusSeconds(7200),
                now.minusSeconds(3600), TokenService.ISSUER);
        mvc.perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, bearer(expired)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tamperedTokenIs401() throws Exception {
        String good = login("asha", "asha-dev-pw");
        int i = good.length() - 10;
        char swapped = good.charAt(i) == 'A' ? 'B' : 'A';
        String tampered = good.substring(0, i) + swapped + good.substring(i + 1);
        mvc.perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, bearer(tampered)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tokenSignedWithAnotherKeyIs401() throws Exception {
        var otherKey = new SecretKeySpec(
                "a-completely-different-secret-0123456789".getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        Instant now = Instant.now();
        String forged = token(NimbusJwtEncoder.withSecretKey(otherKey).build(),
                now, now.plusSeconds(600), TokenService.ISSUER);
        mvc.perform(get("/api/admin/users").header(HttpHeaders.AUTHORIZATION, bearer(forged)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tokenFromAnotherIssuerIs401() throws Exception {
        Instant now = Instant.now();
        String wrongIssuer = token(encoder, now, now.plusSeconds(600), "someone-else");
        mvc.perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, bearer(wrongIssuer)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void garbageTokenIs401() throws Exception {
        mvc.perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, "Bearer not.a.jwt"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void apiIsStatelessAndSetsNoSessionCookie() throws Exception {
        mvc.perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, bearer(login("asha", "asha-dev-pw"))))
                .andExpect(status().isOk())
                .andExpect(header().doesNotExist(HttpHeaders.SET_COOKIE));
    }

    @Test
    void corsPreflightAllowsOnlyTheFrontendOrigin() throws Exception {
        mvc.perform(options("/api/courses")
                        .header(HttpHeaders.ORIGIN, "http://localhost:5173")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "Authorization"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://localhost:5173"));
        mvc.perform(options("/api/courses")
                        .header(HttpHeaders.ORIGIN, "http://evil.example")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));
    }

    @Test
    void enrollmentRulesBehaveForStudents() throws Exception {
        String ravi = bearer(login("ravi", "ravi-dev-pw"));
        var enroll = post("/api/courses/2/enrollments").header(HttpHeaders.AUTHORIZATION, ravi);
        mvc.perform(enroll).andExpect(status().isCreated());
        mvc.perform(enroll).andExpect(status().isConflict());
        mvc.perform(post("/api/courses/99/enrollments").header(HttpHeaders.AUTHORIZATION, ravi))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/courses/1/enrollments/me").header(HttpHeaders.AUTHORIZATION, ravi))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/me/enrollments").header(HttpHeaders.AUTHORIZATION, ravi))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].student", not("asha")));
    }
}
