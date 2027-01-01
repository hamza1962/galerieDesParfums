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
    @Autowired ma.ambremusc.service.GenericCatalogService genericCatalog;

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
    void supprimerUnLabelLeDetacheDesProduits() throws Exception {
        String token = login();
        String res = mvc.perform(post("/api/admin/labels").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"slug\":\"ephemere\",\"nameFr\":\"Éphémère\",\"nameAr\":\"x\",\"sortOrder\":20}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        long label = json.readTree(res).get("id").asLong();
        String body = "{\"slug\":\"test-detache\",\"nameFr\":\"Test\",\"nameAr\":\"Test\",\"price\":100,\"stock\":1,\"active\":true,"
                + "\"labels\":[{\"id\":" + labelId("homme") + "},{\"id\":" + label + "}]}";
        long id = json.readTree(postProduct(token, body, 201)).get("id").asLong();

        // Sans accord explicite : refus, rien ne change.
        mvc.perform(delete("/api/admin/labels/" + label).header("Authorization", "Bearer " + token)).andExpect(status().isConflict());
        mvc.perform(get("/api/products/test-detache")).andExpect(jsonPath("$.labels.length()").value(2));
        // Même forcée, la suppression d'un label de sexe est refusée.
        mvc.perform(delete("/api/admin/labels/" + labelId("homme") + "?detach=true").header("Authorization", "Bearer " + token))
           .andExpect(status().isConflict());

        mvc.perform(delete("/api/admin/labels/" + label + "?detach=true").header("Authorization", "Bearer " + token))
           .andExpect(status().isNoContent());
        mvc.perform(get("/api/products/test-detache")).andExpect(status().isOk())
           .andExpect(jsonPath("$.labels.length()").value(1)).andExpect(jsonPath("$.labels[0].slug").value("homme"));
        mvc.perform(get("/api/labels")).andExpect(jsonPath("$[?(@.slug == 'ephemere')]").isEmpty());
        mvc.perform(delete("/api/admin/products/" + id).header("Authorization", "Bearer " + token)).andExpect(status().isNoContent());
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

    @Test
    void packGenericComposeParLeClient() throws Exception {
        String token = login();
        mvc.perform(get("/api/admin/generic/packs")).andExpect(status().isUnauthorized());

        // L'admin crée un pack : nombre de parfums, contenance et prix.
        savePack(token, "{\"perfumeCount\":0,\"volumeMl\":30,\"price\":150}", 400);
        savePack(token, "{\"perfumeCount\":3,\"volumeMl\":30}", 400);
        String pack = "{\"perfumeCount\":3,\"volumeMl\":30,\"price\":150,\"active\":true}";
        long packId = json.readTree(savePack(token, pack, 201)).get("id").asLong();
        savePack(token, pack, 409);
        mvc.perform(get("/api/generic/packs")).andExpect(status().isOk())
           .andExpect(jsonPath("$.length()").value(1)).andExpect(jsonPath("$[0].volumeMl").value(30));

        // Il choisit les parfums disponibles en generic.
        long a = productId("musc-blanc-soie"), b = productId("ambre-voyage"), hors = productId("oud-majlis");
        setGeneric(token, true, a, b);
        mvc.perform(get("/api/generic/perfumes"))
           .andExpect(jsonPath("$[*].slug", org.hamcrest.Matchers.contains("ambre-voyage", "musc-blanc-soie")));

        // Deux packs différents et un flacon dans la même commande ; un parfum peut être répété.
        int stockA = stock("musc-blanc-soie"), stockHors = stock("oud-majlis");
        String two = packLine(packId, 2, a, a, b) + "," + packLine(packId, 1, b, a, b) + ",{\"productId\":" + hors + ",\"quantity\":1}";
        String ref = json.readTree(postOrder(two, 201)).get("reference").asText();
        JsonNode order = findOrder(token, ref);
        org.junit.jupiter.api.Assertions.assertEquals(970, order.get("subtotal").asInt()); // 3 × 150 + 520
        // Le changement de statut relit la commande : lignes et parfums ne sont ni perdus ni doublés.
        mvc.perform(patch("/api/admin/orders/" + order.get("id").asLong() + "/status").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"CONFIRMEE\"}")).andExpect(status().isOk())
           .andExpect(jsonPath("$.items.length()").value(3))
           .andExpect(jsonPath("$.items[0].productName").value("Pack Generic 3 × 30 ml"))
           .andExpect(jsonPath("$.items[0].packVolumeMl").value(30))
           .andExpect(jsonPath("$.items[0].packPerfumes.length()").value(2))
           .andExpect(jsonPath("$.items[0].packPerfumes[0].name").value("Musc Blanc Soie"))
           .andExpect(jsonPath("$.items[0].packPerfumes[0].maison").value("Maison Nour"))
           .andExpect(jsonPath("$.items[0].packPerfumes[0].sexe").value("Femme"))
           .andExpect(jsonPath("$.items[0].packPerfumes[0].quantity").value(2));
        // Un pack ne touche pas au stock des flacons, ni à la commande ni à l'annulation.
        assertStock("musc-blanc-soie", stockA);
        assertStock("oud-majlis", stockHors - 1);
        setStatus(token, order.get("id").asLong(), "ANNULEE", 200);
        assertStock("musc-blanc-soie", stockA);
        assertStock("oud-majlis", stockHors);

        // Refus : mauvais nombre, parfum hors generic, ni produit ni pack, les deux à la fois.
        postOrder(packLine(packId, 1, a, b), 409);
        postOrder(packLine(packId, 1, a, b, a, b), 409);
        postOrder(packLine(packId, 1, a, b, hors), 409);
        postOrder("{\"quantity\":1}", 400);
        postOrder("{\"productId\":" + a + ",\"packId\":" + packId + ",\"perfumeIds\":[" + a + "],\"quantity\":1}", 400);

        // Enregistrer la fiche d'un parfum ne le retire pas des packs.
        String sheet = mvc.perform(get("/api/products/ambre-voyage")).andReturn().getResponse()
                .getContentAsString(java.nio.charset.StandardCharsets.UTF_8).replace("\"generic\":true", "\"generic\":false");
        mvc.perform(put("/api/admin/products/" + b).header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(sheet)).andExpect(status().isOk())
           .andExpect(jsonPath("$.generic").value(true));

        // Pack masqué : plus proposé ni commandable.
        mvc.perform(put("/api/admin/generic/packs/" + packId).header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(pack.replace("true", "false"))).andExpect(status().isOk());
        mvc.perform(get("/api/generic/packs")).andExpect(jsonPath("$.length()").value(0));
        postOrder(packLine(packId, 1, a, a, b), 409);

        setGeneric(token, false, a, b);
        mvc.perform(get("/api/generic/perfumes")).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(delete("/api/admin/generic/packs/" + packId).header("Authorization", "Bearer " + token))
           .andExpect(status().isNoContent());
        // La commande passée garde sa composition après la suppression du pack.
        org.junit.jupiter.api.Assertions.assertEquals(2, findOrder(token, ref).get("items").get(0).get("packPerfumes").size());
    }

    @Test
    void parfumGenericHorsCatalogue() throws Exception {
        String token = login();
        long femme = labelId("femme");
        String body = "{\"maison\":\"%s\",\"name\":\"%s\",\"sexeId\":%d}";
        perfume(token, post("/api/admin/generic/perfumes"), body.formatted("", "Libre", femme), 400);
        perfume(token, post("/api/admin/generic/perfumes"), body.formatted("Marque Inédite", "Libre", labelId("orientaux")), 400);
        JsonNode p = json.readTree(perfume(token, post("/api/admin/generic/perfumes"), body.formatted("Marque Inédite", "Libre", femme), 201));
        long id = p.get("id").asLong();
        perfume(token, post("/api/admin/generic/perfumes"), body.formatted("marque inédite", "LIBRE", femme), 409);

        // Disponible dans les packs, mais ni en boutique ni dans les produits de l'admin.
        mvc.perform(get("/api/generic/perfumes")).andExpect(jsonPath("$.length()").value(1))
           .andExpect(jsonPath("$[0].maison.name").value("Marque Inédite")).andExpect(jsonPath("$[0].labels[0].slug").value("femme"));
        mvc.perform(get("/api/products?q=Libre")).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get("/api/products/" + p.get("slug").asText())).andExpect(status().isNotFound());
        mvc.perform(get("/api/admin/products").header("Authorization", "Bearer " + token))
           .andExpect(jsonPath("$[?(@.id == " + id + ")]").isEmpty());
        postOrder("{\"productId\":" + id + ",\"quantity\":1}", 400); // pas vendu seul
        long pack = json.readTree(savePack(token, "{\"perfumeCount\":2,\"volumeMl\":15,\"price\":80,\"active\":true}", 201)).get("id").asLong();
        String ref = json.readTree(postOrder(packLine(pack, 1, id, id), 201)).get("reference").asText();

        perfume(token, put("/api/admin/generic/perfumes/" + id), body.formatted("Marque Inédite", "Libre Intense", labelId("unisexe")), 200);
        mvc.perform(get("/api/generic/perfumes")).andExpect(jsonPath("$[0].nameFr").value("Libre Intense"))
           .andExpect(jsonPath("$[0].labels.length()").value(1)).andExpect(jsonPath("$[0].labels[0].slug").value("unisexe"));
        // Un produit du catalogue ne se modifie ni ne se supprime d'ici.
        perfume(token, delete("/api/admin/generic/perfumes/" + productId("oud-majlis")), "", 404);
        perfume(token, delete("/api/admin/generic/perfumes/" + id), "", 204);
        mvc.perform(get("/api/generic/perfumes")).andExpect(jsonPath("$.length()").value(0));
        org.junit.jupiter.api.Assertions.assertEquals("Libre",
                findOrder(token, ref).get("items").get(0).get("packPerfumes").get(0).get("name").asText());
        perfume(token, delete("/api/admin/generic/packs/" + pack), "", 204);
    }

    @Test
    void importDesParfumsGenericSansDoublon() throws Exception {
        String token = login();
        String list = """
            # commentaire
            homme;Maison Import;212 VIP
            femme;Maison Import;212 VIP
            femme;Maison Import;Été Doré EDP
            unisexe;Maison Nour;OUD MAJLIS
            unisexe;Maison Nour;Ambre;Ambre Impérial
            """;
        // Oud Majlis et Ambre Impérial sont déjà au catalogue : rendus disponibles, pas recréés.
        org.junit.jupiter.api.Assertions.assertEquals("ImportResult[created=3, matched=2]", genericCatalog.importLines(list).toString());
        org.junit.jupiter.api.Assertions.assertEquals("ImportResult[created=0, matched=5]",
                genericCatalog.importLines(list.replace("Été Doré EDP", "ete dore Eau de Parfum")).toString());
        String res = mvc.perform(get("/api/generic/perfumes")).andExpect(jsonPath("$.length()").value(5))
                .andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);

        // La fiche accepte aussi un même nom pour un autre sexe, mais pas pour le même.
        String vip = "{\"maison\":\"Maison Import\",\"name\":\"212 vip\",\"sexeId\":%d}";
        perfume(token, post("/api/admin/generic/perfumes"), vip.formatted(labelId("homme")), 409);
        long id = json.readTree(perfume(token, post("/api/admin/generic/perfumes"), vip.formatted(labelId("unisexe")), 201)).get("id").asLong();
        perfume(token, delete("/api/admin/generic/perfumes/" + id), "", 204);

        // Une marque qui n'a que des parfums Generic ne compte aucun produit, mais ne se supprime pas.
        mvc.perform(get("/api/admin/maisons").header("Authorization", "Bearer " + token))
           .andExpect(jsonPath("$[?(@.name == 'Maison Import')].productCount").value(0));
        for (JsonNode p : json.readTree(res)) {
            if (!p.get("genericOnly").asBoolean()) { setGeneric(token, false, p.get("id").asLong()); continue; }
            perfume(token, delete("/api/admin/maisons/" + p.get("maison").get("id").asLong()), "", 409);
            perfume(token, delete("/api/admin/generic/perfumes/" + p.get("id").asLong()), "", 204);
        }
    }

    private String perfume(String token, org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder req,
                           String body, int expected) throws Exception {
        return mvc.perform(req.header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().is(expected)).andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
    }

    private String savePack(String token, String body, int expected) throws Exception {
        return mvc.perform(post("/api/admin/generic/packs").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().is(expected)).andReturn().getResponse().getContentAsString();
    }

    private void setGeneric(String token, boolean available, Long... ids) throws Exception {
        mvc.perform(put("/api/admin/generic/perfumes").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(java.util.Map.of("ids", ids, "available", available))))
           .andExpect(status().isNoContent());
    }

    private String packLine(long packId, int quantity, Long... perfumes) {
        return "{\"packId\":%d,\"quantity\":%d,\"perfumeIds\":%s}".formatted(packId, quantity, java.util.Arrays.toString(perfumes));
    }

    private String postOrder(String items, int expected) throws Exception {
        String body = "{\"fullName\":\"Test Pack\",\"phone\":\"0612345678\",\"city\":\"Rabat\",\"address\":\"Rue 1\",\"items\":[" + items + "]}";
        return mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().is(expected)).andReturn().getResponse().getContentAsString();
    }

    private JsonNode findOrder(String token, String ref) throws Exception {
        for (JsonNode o : json.readTree(mvc.perform(get("/api/admin/orders").header("Authorization", "Bearer " + token))
                .andReturn().getResponse().getContentAsString()))
            if (ref.equals(o.get("reference").asText())) return o;
        throw new AssertionError("commande introuvable : " + ref);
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
