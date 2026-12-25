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
    void catalogueEtLabelsSontPublics() throws Exception {
        mvc.perform(get("/api/labels")).andExpect(status().isOk()).andExpect(jsonPath("$[0].slug").value("createurs"));
        mvc.perform(get("/api/products?label=orientaux")).andExpect(status().isOk())
           .andExpect(jsonPath("$[0].labels[0].slug").value("orientaux"));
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
        mvc.perform(post("/api/admin/labels").header("Authorization", "Bearer " + token)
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

    @Test
    void unParfumPeutAvoirPlusieursLabels() throws Exception {
        // Oud Majlis porte à la fois « Homme » et « Parfums de niche ».
        mvc.perform(get("/api/products?label=homme,parfums-de-niche")).andExpect(status().isOk())
           .andExpect(jsonPath("$.length()").value(1)).andExpect(jsonPath("$[0].slug").value("oud-majlis"));
        mvc.perform(get("/api/products?label=femme,parfums-de-niche")).andExpect(jsonPath("$.length()").value(0));

        String token = login();
        long homme = labelId("homme"), niche = labelId("parfums-de-niche");
        String res = saveProduct(token, "[{\"id\":%d},{\"id\":%d}]".formatted(homme, niche), 201);
        long id = json.readTree(res).get("id").asLong();
        mvc.perform(get("/api/products/test-labels")).andExpect(jsonPath("$.labels.length()").value(2));
        // Le sexe est obligatoire et unique.
        saveProduct(token, "[]", 400);
        saveProduct(token, "[{\"id\":%d}]".formatted(niche), 400);
        saveProduct(token, "[{\"id\":%d},{\"id\":%d}]".formatted(homme, labelId("femme")), 400);
        mvc.perform(delete("/api/admin/labels/" + labelId("unisexe")).header("Authorization", "Bearer " + token))
           .andExpect(status().isConflict());
        mvc.perform(get("/api/labels")).andExpect(jsonPath("$[?(@.sexe == true)].nameFr",
                org.hamcrest.Matchers.contains("Homme", "Femme", "Unisexe")));

        // Un label utilisé ne peut pas être supprimé.
        mvc.perform(delete("/api/admin/labels/" + niche).header("Authorization", "Bearer " + token))
           .andExpect(status().isConflict());
        mvc.perform(delete("/api/admin/products/" + id).header("Authorization", "Bearer " + token))
           .andExpect(status().isNoContent());
    }

    @Test
    void decanteAvecPrixParCapacite() throws Exception {
        String token = login();
        String base = "{\"slug\":\"test-decante\",\"nameFr\":\"Test décante\",\"nameAr\":\"Test\",\"price\":500,\"stock\":1,"
                + "\"active\":true,\"labels\":[{\"id\":" + labelId("homme") + "}],\"decants\":%s}";
        postProduct(token, base.formatted("[{\"volumeMl\":15,\"price\":50}]"), 400);
        postProduct(token, base.formatted("[{\"volumeMl\":10}]"), 400);
        postProduct(token, base.formatted("[{\"volumeMl\":10,\"price\":60},{\"volumeMl\":10,\"price\":70}]"), 400);
        long id = json.readTree(postProduct(token,
                base.formatted("[{\"volumeMl\":20,\"price\":110},{\"volumeMl\":10,\"price\":60}]"), 201)).get("id").asLong();

        // Le label « Décante » est posé tout seul et sert de filtre.
        mvc.perform(get("/api/products?label=decante")).andExpect(jsonPath("$.length()").value(1))
           .andExpect(jsonPath("$[0].slug").value("test-decante"))
           .andExpect(jsonPath("$[0].labels.length()").value(2))
           .andExpect(jsonPath("$[0].decants.length()").value(2))
           .andExpect(jsonPath("$[0].decants[0].volumeMl").value(10));

        // Un flacon et deux décantes : prix du serveur, et seul le flacon sort du stock.
        String order = """
            {"fullName":"Test","phone":"0612345678","city":"Rabat","address":"Rue 1",
             "items":[{"productId":%d,"quantity":1},{"productId":%d,"quantity":2,"decantMl":10}]}""".formatted(id, id);
        String ref = json.readTree(mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content(order))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.subtotal").value(620))
                .andReturn().getResponse().getContentAsString()).get("reference").asText();
        assertStock("test-decante", 0);
        // Capacité non proposée pour ce parfum.
        mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON)
                .content(order.replace("{\"productId\":" + id + ",\"quantity\":1},", "").replace("\"decantMl\":10", "\"decantMl\":5"))).andExpect(status().isConflict());

        // L'annulation ne remet en stock que le flacon.
        for (JsonNode o : json.readTree(mvc.perform(get("/api/admin/orders").header("Authorization", "Bearer " + token))
                .andReturn().getResponse().getContentAsString()))
            if (ref.equals(o.get("reference").asText())) setStatus(token, o.get("id").asLong(), "ANNULEE", 200);
        assertStock("test-decante", 1);

        // Case décochée : plus de décante ni de label.
        mvc.perform(put("/api/admin/products/" + id).header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(base.formatted("[]"))).andExpect(status().isOk());
        mvc.perform(get("/api/products/test-decante")).andExpect(jsonPath("$.decants.length()").value(0))
           .andExpect(jsonPath("$.labels.length()").value(1));
        mvc.perform(delete("/api/admin/products/" + id).header("Authorization", "Bearer " + token))
           .andExpect(status().isNoContent());
    }

    private String postProduct(String token, String body, int expected) throws Exception {
        return mvc.perform(post("/api/admin/products").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().is(expected)).andReturn().getResponse().getContentAsString();
    }

    private String saveProduct(String token, String labels, int expected) throws Exception {
        String slug = expected == 201 ? "test-labels" : "test-sans-label";
        String body = "{\"slug\":\"%s\",\"nameFr\":\"Test\",\"nameAr\":\"Test\",\"price\":100,\"stock\":1,\"active\":true,\"labels\":%s}"
                .formatted(slug, labels);
        return mvc.perform(post("/api/admin/products").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().is(expected)).andReturn().getResponse().getContentAsString();
    }

    private long labelId(String slug) throws Exception {
        for (JsonNode l : json.readTree(mvc.perform(get("/api/labels")).andReturn().getResponse().getContentAsString()))
            if (slug.equals(l.get("slug").asText())) return l.get("id").asLong();
        throw new AssertionError("label introuvable : " + slug);
    }

    @Test
    void annulationRemetLeStockEtRetablissementLeReprend() throws Exception {
        String token = login();
        String slug = "cedre-atlas";
        int initial = stock(slug);
        long id = order(token, slug, 3);
        assertStock(slug, initial - 3);

        setStatus(token, id, "CONFIRMEE", 200);
        assertStock(slug, initial - 3);
        setStatus(token, id, "ANNULEE", 200);
        assertStock(slug, initial);
        setStatus(token, id, "ANNULEE", 200); // une seconde annulation ne compte pas deux fois
        assertStock(slug, initial);
        setStatus(token, id, "CONFIRMEE", 200);
        assertStock(slug, initial - 3);

        // Le stock libéré est revendu : la commande annulée ne peut plus être rétablie.
        setStatus(token, id, "ANNULEE", 200);
        order(token, slug, initial);
        setStatus(token, id, "NOUVELLE", 409);
        assertStock(slug, 0);
        mvc.perform(get("/api/admin/orders").header("Authorization", "Bearer " + token))
           .andExpect(jsonPath("$[?(@.id == " + id + ")].status").value("ANNULEE"));
    }

    /** Passe une commande et retourne son identifiant. */
    private long order(String token, String slug, int quantity) throws Exception {
        String body = """
            {"fullName":"Test Stock","phone":"0612345678","city":"Rabat","address":"Rue 1",
             "items":[{"productId":%d,"quantity":%d}]}""".formatted(productId(slug), quantity);
        String res = mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String ref = json.readTree(res).get("reference").asText();
        String all = mvc.perform(get("/api/admin/orders").header("Authorization", "Bearer " + token))
                .andReturn().getResponse().getContentAsString();
        for (JsonNode o : json.readTree(all)) if (ref.equals(o.get("reference").asText())) return o.get("id").asLong();
        throw new AssertionError("commande introuvable : " + ref);
    }

    private void setStatus(String token, long id, String value, int expected) throws Exception {
        mvc.perform(patch("/api/admin/orders/" + id + "/status").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"" + value + "\"}"))
           .andExpect(status().is(expected));
    }

    private int stock(String slug) throws Exception {
        return json.readTree(mvc.perform(get("/api/products/" + slug)).andReturn().getResponse().getContentAsString())
                .get("stock").asInt();
    }

    private void assertStock(String slug, int expected) throws Exception {
        org.junit.jupiter.api.Assertions.assertEquals(expected, stock(slug), "stock de " + slug);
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
