package com.example.enroll;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/** The two optional profiles: "defaults" (Boot's own security) and "oauth" (second chain). */
class ProfilesTest {

    @Nested
    @SpringBootTest(properties = "spring.security.user.password=test-pass")
    @AutoConfigureMockMvc
    @ActiveProfiles({"test", "defaults"})
    class DefaultsProfile {

        @Autowired MockMvc mvc;

        @Test
        void everythingNeedsLogin() throws Exception {
            mvc.perform(get("/api/courses")).andExpect(status().isUnauthorized());
        }

        @Test
        void httpBasicWithTheConfiguredUserWorks() throws Exception {
            mvc.perform(get("/api/courses").with(httpBasic("user", "test-pass")))
                    .andExpect(status().isOk());
        }

        @Test
        void postWithoutCsrfTokenIs403() throws Exception {
            mvc.perform(post("/api/courses").with(httpBasic("user", "test-pass"))
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"title\":\"x\"}"))
                    .andExpect(status().isForbidden());
        }
    }

    @Nested
    @SpringBootTest(properties = {
            "spring.security.oauth2.client.registration.github.client-id=test-id",
            "spring.security.oauth2.client.registration.github.client-secret=test-secret"})
    @AutoConfigureMockMvc
    @ActiveProfiles({"test", "oauth"})
    class OAuthProfile {

        @Autowired MockMvc mvc;

        @Test
        void githubLoginRedirectsToGithub() throws Exception {
            mvc.perform(get("/oauth2/authorization/github"))
                    .andExpect(status().is3xxRedirection())
                    .andExpect(header().string("Location", containsString("github.com/login/oauth/authorize")))
                    .andExpect(header().string("Location", containsString("client_id=test-id")))
                    .andExpect(header().string("Location", containsString("/login/oauth2/code/github")))
                    .andExpect(header().string("Location", containsString("scope=read:user")));
        }

        @Test
        void apiChainStillAnswers401ForAnonymous() throws Exception {
            mvc.perform(get("/api/me")).andExpect(status().isUnauthorized());
        }
    }
}
