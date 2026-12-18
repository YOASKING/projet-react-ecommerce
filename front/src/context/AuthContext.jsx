import { createContext, useContext, useState, useCallback, useMemo, useEffect } from "react";
import { PRODUITS } from "../data/produits";
import { apiConnexion, apiInscription } from "../api/auth";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [utilisateur, setUtilisateur] = useState(() => {
    try {
      const session = localStorage.getItem("session_utilisateur");
      return session ? JSON.parse(session) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      if (utilisateur) {
        localStorage.setItem("session_utilisateur", JSON.stringify(utilisateur));
      } else {
        localStorage.removeItem("session_utilisateur");
      }
    } catch (e) {
      console.error("Erreur écriture session", e);
    }
  }, [utilisateur]);

  const [produits, setProduits] = useState(() => {
    try {
      const prods = localStorage.getItem("produits_catalogue");
      return prods ? JSON.parse(prods) : PRODUITS;
    } catch {
      return PRODUITS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("produits_catalogue", JSON.stringify(produits));
    } catch (e) {
      console.error("Erreur sauvegarde produits", e);
    }
  }, [produits]);

  const [panier, setPanier] = useState(() => {
    try {
      const p = localStorage.getItem("panier_articles");
      return p ? JSON.parse(p) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("panier_articles", JSON.stringify(panier));
    } catch (e) {
      console.error("Erreur sauvegarde panier", e);
    }
  }, [panier]);

  const inscrireUtilisateur = useCallback(async (nouveauCompte) => {
    const data = await apiInscription({
      nom: nouveauCompte.nom || "Utilisateur",
      prenom: nouveauCompte.prenom || "",
      email: nouveauCompte.email,
      identifiant: nouveauCompte.identifiant,
      password: nouveauCompte.motDePasse || nouveauCompte.mdp || nouveauCompte.password,
      role: nouveauCompte.role || "user",
    });
    return data.utilisateur;
  }, []);

  const connecter = useCallback(async (identifiantOuObjet, password) => {
    if (typeof identifiantOuObjet === "object" && identifiantOuObjet !== null) {
      setUtilisateur(identifiantOuObjet);
      return identifiantOuObjet;
    }

    const session = await apiConnexion({
      identifiant: identifiantOuObjet,
      password,
    });
    setUtilisateur(session);
    return session;
  }, []);

  const deconnecter = useCallback(() => {
    setUtilisateur(null);
    try {
      localStorage.removeItem("session_utilisateur");
    } catch (e) {
      console.error(e);
    }
  }, []);

  const ajouterProduit = useCallback((nouveauProduit) => {
    setProduits((prev) => [
      {
        id: Date.now(),
        nom: nouveauProduit.nom,
        prix: Number(nouveauProduit.prix),
        categorie: nouveauProduit.categorie || "Divers",
      },
      ...prev,
    ]);
  }, []);

  const supprimerProduit = useCallback((id) => {
    setProduits((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const ajouterAuPanier = useCallback((produit) => {
    setPanier((prev) => {
      const existant = prev.find((item) => item.id === produit.id);
      if (existant) {
        return prev.map((item) =>
          item.id === produit.id ? { ...item, quantite: item.quantite + 1 } : item
        );
      }
      return [...prev, { ...produit, quantite: 1 }];
    });
  }, []);

  const retirerDuPanier = useCallback((id) => {
    setPanier((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, quantite: item.quantite - 1 } : item))
        .filter((item) => item.quantite > 0)
    );
  }, []);

  const supprimerDuPanier = useCallback((id) => {
    setPanier((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const viderPanier = useCallback(() => {
    setPanier([]);
  }, []);

  const totalPanier = useMemo(
    () => panier.reduce((acc, item) => acc + item.prix * item.quantite, 0),
    [panier]
  );

  const nombreArticlesPanier = useMemo(
    () => panier.reduce((acc, item) => acc + item.quantite, 0),
    [panier]
  );

  const estAdmin = utilisateur?.role === "admin";

  return (
    <AuthContext.Provider
      value={{
        utilisateur,
        connecter,
        deconnecter,
        inscrireUtilisateur,
        estAdmin,
        produits,
        ajouterProduit,
        supprimerProduit,
        panier,
        ajouterAuPanier,
        retirerDuPanier,
        supprimerDuPanier,
        viderPanier,
        totalPanier,
        nombreArticlesPanier,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth doit être utilisé à l'intérieur d'un AuthProvider");
  }
  return context;
}
