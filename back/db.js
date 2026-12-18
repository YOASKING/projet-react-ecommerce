import Database from "better-sqlite3";
import bcrypt from "bcryptjs";

export const db = new Database("boutique.db");
db.pragma("foreign_keys = ON");

const SALT_ROUNDS = 10;

db.exec(`
CREATE TABLE IF NOT EXISTS utilisateurs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL,
  prenom TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  identifiant TEXT UNIQUE,
  mot_de_passe TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user'
);

CREATE TABLE IF NOT EXISTS produits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL,
  prix REAL NOT NULL
);
`);

const colonnes = db.prepare("PRAGMA table_info(utilisateurs)").all().map((c) => c.name);
if (!colonnes.includes("role")) {
  db.exec("ALTER TABLE utilisateurs ADD COLUMN role TEXT NOT NULL DEFAULT 'user'");
}
if (!colonnes.includes("identifiant")) {
  db.exec("ALTER TABLE utilisateurs ADD COLUMN identifiant TEXT");
}

const utilisateursExistants = db.prepare("SELECT id, mot_de_passe FROM utilisateurs").all();
const majHash = db.prepare("UPDATE utilisateurs SET mot_de_passe = ? WHERE id = ?");
for (const u of utilisateursExistants) {
  if (u.mot_de_passe && !u.mot_de_passe.startsWith("$2")) {
    majHash.run(bcrypt.hashSync(u.mot_de_passe, SALT_ROUNDS), u.id);
  }
}

const { total } = db.prepare("SELECT COUNT(*) AS total FROM produits").get();
if (total === 0) {
  const ajouter = db.prepare("INSERT INTO produits (nom, prix) VALUES (?, ?)");
  ajouter.run("Lyon → Amsterdam (TGV INOUI + Air France)", 320);
  ajouter.run("Paris → Berlin (TGV Lyria + Lufthansa)", 380);
  ajouter.run("Marseille → Londres (TGV + Eurostar)", 350);
  ajouter.run("Bordeaux → Rome (TGV + ITA Airways)", 320);
}

function upsertUtilisateur({ nom, prenom, email, identifiant, motDePasse, role }) {
  const existant = db.prepare("SELECT id FROM utilisateurs WHERE email = ?").get(email);
  if (existant) return;
  db.prepare(
    "INSERT INTO utilisateurs (nom, prenom, email, identifiant, mot_de_passe, role) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(nom, prenom, email, identifiant, bcrypt.hashSync(motDePasse, SALT_ROUNDS), role);
}

upsertUtilisateur({
  nom: "Martin",
  prenom: "Camille",
  email: "camille.martin@example.com",
  identifiant: "camille",
  motDePasse: "AeroRails2026!",
  role: "user",
});

upsertUtilisateur({
  nom: "Admin",
  prenom: "Super",
  email: "admin@shop.fr",
  identifiant: "admin",
  motDePasse: "admin123",
  role: "admin",
});

upsertUtilisateur({
  nom: "Dupont",
  prenom: "Alice",
  email: "alice@example.com",
  identifiant: "alice",
  motDePasse: "react123",
  role: "user",
});

const completerIdentifiant = db.prepare(
  "UPDATE utilisateurs SET identifiant = ? WHERE email = ? AND (identifiant IS NULL OR identifiant = '')"
);
completerIdentifiant.run("camille", "camille.martin@example.com");
completerIdentifiant.run("admin", "admin@shop.fr");
completerIdentifiant.run("alice", "alice@example.com");
