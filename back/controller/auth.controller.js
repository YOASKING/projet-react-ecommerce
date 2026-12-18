import bcrypt from "bcryptjs";
import { db } from "../db.js";

const SALT_ROUNDS = 10;

function utilisateurPublic(user) {
  return {
    id: user.id,
    nom: user.nom,
    prenom: user.prenom,
    email: user.email,
    identifiant: user.identifiant,
    role: user.role || "user",
  };
}

function trouverUtilisateur(identifiantOuEmail) {
  const saisi = String(identifiantOuEmail || "").trim();
  if (!saisi) return null;
  return db
    .prepare(
      `SELECT * FROM utilisateurs
       WHERE lower(email) = lower(?) OR lower(identifiant) = lower(?)`
    )
    .get(saisi, saisi);
}

export function inscription(req, res) {
  const { nom, prenom, email, identifiant, password, role } = req.body;
  if (!nom || !email || !password) {
    return res.status(400).json({ message: "Nom, email et mot de passe sont requis." });
  }

  const roleFinal = role === "admin" ? "admin" : "user";
  const identifiantFinal = (identifiant || email.split("@")[0]).trim();
  const hash = bcrypt.hashSync(password, SALT_ROUNDS);

  try {
    const info = db
      .prepare(
        "INSERT INTO utilisateurs (nom, prenom, email, identifiant, mot_de_passe, role) VALUES (?, ?, ?, ?, ?, ?)"
      )
      .run(nom, prenom || "", email.trim(), identifiantFinal, hash, roleFinal);

    const user = db.prepare("SELECT * FROM utilisateurs WHERE id = ?").get(info.lastInsertRowid);
    res.status(201).json({ message: "Compte créé avec succès", utilisateur: utilisateurPublic(user) });
  } catch (err) {
    if (err.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({ message: "Cet email ou identifiant est déjà utilisé." });
    }
    res.status(500).json({ message: "Erreur serveur" });
  }
}

export function connexion(req, res) {
  const { email, identifiant, password } = req.body;
  const login = identifiant || email;

  if (!login || !password) {
    return res.status(400).json({ message: "Identifiant et mot de passe requis." });
  }

  const user = trouverUtilisateur(login);
  if (!user || !bcrypt.compareSync(password, user.mot_de_passe)) {
    return res.status(401).json({ message: "Email ou mot de passe incorrect." });
  }

  res.json(utilisateurPublic(user));
}
