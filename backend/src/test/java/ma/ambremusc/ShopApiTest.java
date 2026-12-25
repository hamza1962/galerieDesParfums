package ma.ambremusc;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:test;MODE=PostgreSQL")
@AutoConfigureMockMvc
class ShopApiTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    @Test
    void catalogueEtCategoriesSontPublics() throws Exception {
        mvc.perform(get("/api/categories")).andExpect(status().isOk()).andExpect(jsonPath("$[0].slug").value("createurs"));
        mvc.perform(get("/api/products?category=orientaux")).andExpect(status().isOk())
           .andExpect(jsonPath("$[0].category.slug").value("orientaux"));
        mvc.perform(get("/api/products/ambre-imperial")).andExpect(status().isOk())
           .andExpect(jsonPath("$.nameAr").value("عنبر إمبراطوري"));
    }

    @Test
    void commandeAvecPromoEtLivraisonFes() throws Exception {
        long id = productId("ambre-imperial"); // 390 DH
        String body = """
            {"fullName":"Test Client","phone":"06 12 34 56 78","city":"Fes","address":"Rue 1",
             "promoCode":"bienvenue10","items":[{"productId":%d,"quantity":2}]}""".formatted(id);
        mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content(body))
           .andExpect(status().isCreated())
           .andExpect(jsonPath("$.subtotal").value(780))
           .andExpect(jsonPath("$.discount").value(78.0))
           .andExpect(jsonPath("$.deliveryFee").value(15))
           .andExpect(jsonPath("$.total").value(717.0))
           .andExpect(jsonPath("$.freeSample").value(true));
    }

    @Test
    void livraisonHorsFesEtTelephoneInvalide() throws Exception {
        mvc.perform(get("/api/delivery-fee?city=Casablanca")).andExpect(jsonPath("$.fee").value(35));
        String bad = """
            {"fullName":"X","phone":"123","city":"Rabat","address":"a","items":[{"productId":1,"quantity":1}]}""";
        mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content(bad))
           .andExpect(status().isBadRequest());
    }

    @Test
    void adminProtegeEtConnexion() throws Exception {
        mvc.perform(get("/api/admin/orders")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"admin\",\"password\":\"faux\"}")).andExpect(status().isUnauthorized());
        String res = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"admin\",\"password\":\"admin-local-2026\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String token = json.readTree(res).get("token").asText();
        mvc.perform(post("/api/admin/promos").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"code\":\"ete50\",\"type\":\"FIXED\",\"amount\":50}"))
           .andExpect(status().isCreated()).andExpect(jsonPath("$.code").value("ETE50"));
        mvc.perform(post("/api/admin/categories").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"slug\":\"montres\",\"nameFr\":\"Montres\",\"nameAr\":\"ساعات\",\"sortOrder\":9}"))
           .andExpect(status().isCreated());
    }

    @Test
    void maisonsImporteesEtTrieesParUtilisation() throws Exception {
        // Les 2 maisons de démo ont des produits : elles passent devant les maisons sans produit.
        String token = login();
        String all = mvc.perform(get("/api/admin/maisons").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        JsonNode list = json.readTree(all);
        org.junit.jupiter.api.Assertions.assertTrue(list.size() > 60, "liste importée");
        for (int i = 1; i < list.size(); i++) {
            org.junit.jupiter.api.Assertions.assertTrue(
                list.get(i - 1).get("productCount").asLong() >= list.get(i).get("productCount").asLong(), "tri par utilisation");
        }
        org.junit.jupiter.api.Assertions.assertEquals("Maison Nour", list.get(0).get("name").asText());

        mvc.perform(get("/api/maisons")).andExpect(jsonPath("$[0].name").value("Maison Nour"))
           .andExpect(jsonPath("$.length()").value(2));
        mvc.perform(get("/api/products?maison=atelier-saba")).andExpect(jsonPath("$.length()").value(3));
        mvc.perform(get("/api/products/oud-majlis")).andExpect(jsonPath("$.maison.name").value("Maison Nour"));

        mvc.perform(post("/api/admin/maisons/import").header("Authorization", "Bearer " + token)
                .contentType(MediaType.TEXT_PLAIN).content("Dior;France\nMaison Test;Maroc\n\n"))
           .andExpect(jsonPath("$.created").value(1)).andExpect(jsonPath("$.skipped").value(1));
    }

    private String login() throws Exception {
        String res = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"admin\",\"password\":\"admin-local-2026\"}"))
                .andReturn().getResponse().getContentAsString();
        return json.readTree(res).get("token").asText();
    }

    private long productId(String slug) throws Exception {
        String r = mvc.perform(get("/api/products/" + slug)).andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        JsonNode n = json.readTree(r);
        return n.get("id").asLong();
    }
}
