import { useEffect, useState } from "react";

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
} from "firebase/firestore";

import { db } from "../firebase/firebase";

function Categories() {
  const [categoryName, setCategoryName] = useState("");
  const [categories, setCategories] = useState([]);

  const loadCategories = async () => {
    const snapshot = await getDocs(collection(db, "categories"));

    const list = snapshot.docs
      .map((categoryDocument) => ({
        id: categoryDocument.id,
        ...categoryDocument.data(),
      }))
      .sort((a, b) => a.name.localeCompare(b.name, "tr"));

    setCategories(list);
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const saveCategory = async () => {
  const cleanCategoryName = categoryName.trim();

  if (!cleanCategoryName) {
    return;
  }

  const categoryExists = categories.some(
    (category) =>
      category.name.toLocaleLowerCase("tr-TR") ===
      cleanCategoryName.toLocaleLowerCase("tr-TR")
  );

  if (categoryExists) {
    window.alert(`"${cleanCategoryName}" kategorisi zaten mevcut.`);

    return;
  }

  await addDoc(collection(db, "categories"), {
    name: cleanCategoryName,
  });

  setCategoryName("");

  await loadCategories();
};
const editCategory = async (category) => {
  const newCategoryName = window.prompt(
    "Yeni kategori adını girin:",
    category.name
  );

  if (newCategoryName === null) {
    return;
  }

  const cleanCategoryName = newCategoryName.trim();

  if (!cleanCategoryName) {
    window.alert("Kategori adı boş olamaz.");
    return;
  }

  const categoryExists = categories.some(
    (currentCategory) =>
      currentCategory.id !== category.id &&
      currentCategory.name.toLocaleLowerCase("tr-TR") ===
        cleanCategoryName.toLocaleLowerCase("tr-TR")
  );

  if (categoryExists) {
    window.alert(`"${cleanCategoryName}" kategorisi zaten mevcut.`);
    return;
  }

  const companiesQuery = query(
    collection(db, "companies"),
    where("category", "==", category.name)
  );

  const companiesSnapshot = await getDocs(companiesQuery);

  for (const companyDocument of companiesSnapshot.docs) {
    await updateDoc(
      doc(db, "companies", companyDocument.id),
      {
        category: cleanCategoryName,
      }
    );
  }

  await updateDoc(doc(db, "categories", category.id), {
    name: cleanCategoryName,
  });

  await loadCategories();
};
  const deleteCategory = async (category) => {
    const companiesQuery = query(
      collection(db, "companies"),
      where("category", "==", category.name)
    );

    const companiesSnapshot = await getDocs(companiesQuery);

    if (!companiesSnapshot.empty) {
      window.alert(
        `"${category.name}" kategorisi ${companiesSnapshot.size} firmada kullanılıyor. Bu kategori silinemez.`
      );

      return;
    }

    const confirmation = window.confirm(
      `"${category.name}" kategorisini silmek istediğinize emin misiniz?`
    );

    if (!confirmation) {
      return;
    }

    await deleteDoc(doc(db, "categories", category.id));

    await loadCategories();
  };

  return (
    <div className="page-content">
      <h1>KATEGORİLER</h1>

      <div className="card">
        <input
          type="text"
          placeholder="Kategori Adı"
          value={categoryName}
          onChange={(e) => setCategoryName(e.target.value)}
        />

        <button type="button" onClick={saveCategory}>
          + KATEGORİ EKLE
        </button>

        <hr />

       {categories.map((category) => (
  <div key={category.id}>
    <span>{category.name}</span>

    <button
      type="button"
      onClick={() => editCategory(category)}
    >
      DÜZENLE
    </button>

    <button
      type="button"
      onClick={() => deleteCategory(category)}
    >
      SİL
    </button>
  </div>
))} 
      </div>
    </div>
  );
}

export default Categories;