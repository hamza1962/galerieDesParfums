package ma.ambremusc.model;

import jakarta.persistence.*;

/** Petit stockage clé / valeur pour l'état interne de l'application (ex. version de la liste des maisons). */
@Entity
public class AppSetting {
    @Id @Column(name = "setting_key", length = 80) private String key;
    @Column(name = "setting_value", length = 500) private String value;

    public AppSetting() {}
    public AppSetting(String key, String value) { this.key = key; this.value = value; }
    public String getKey() { return key; }
    public String getValue() { return value; }
    public void setValue(String value) { this.value = value; }
}
