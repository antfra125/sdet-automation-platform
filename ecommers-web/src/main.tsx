import { StrictMode, useEffect, useRef, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

type Product = { id: number; name: string; price: number; stock: number };

async function apiRequest(
  path: string,
  options?: RequestInit,
): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(path, options);
  } catch {
    throw new Error("Kunde inte nå API:t. Kontrollera att servern är igång.");
  }
  if (!response.ok) {
    if (response.status === 400)
      throw new Error("Kontrollera produktens namn, pris och lagersaldo.");
    if (response.status === 404)
      throw new Error("Produkten finns inte längre. Uppdatera listan.");
    throw new Error(
      "Kunde inte slutföra åtgärden. Kontrollera API:t och databasen och försök igen.",
    );
  }
  return response;
}

function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  async function loadProducts() {
    setLoading(true);
    setError("");
    try {
      const response = await apiRequest("/api/products");
      setProducts(await response.json());
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadProducts();
  }, []);

  async function createProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name")).trim();
    if (!name) {
      setError(
        "Produktnamnet måste innehålla minst ett tecken som inte är blanksteg.",
      );
      nameInput.current?.focus();
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await apiRequest("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          price: Number(data.get("price")),
          stock: Number(data.get("stock")),
        }),
      });
      const product: Product = await response.json();
      setProducts((current) =>
        [...current, product].sort((a, b) => a.id - b.id),
      );
      form.reset();
      setQuery("");
      setFilter("all");
      setNotice(`${product.name} har lagts till.`);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(product: Product) {
    setSelected(product);
    dialog.current?.showModal();
  }

  async function deleteProduct() {
    if (!selected) return;
    setDeleting(true);
    setError("");
    setNotice("");
    try {
      await apiRequest(`/api/products/${selected.id}`, { method: "DELETE" });
      setProducts((current) =>
        current.filter((product) => product.id !== selected.id),
      );
      setNotice(`${selected.name} har tagits bort.`);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setDeleting(false);
      dialog.current?.close();
    }
  }

  const filtered = products.filter(
    (product) =>
      product.name
        .toLocaleLowerCase("sv")
        .includes(query.toLocaleLowerCase("sv")) &&
      (filter !== "empty" || product.stock === 0),
  );
  const outOfStock = products.filter((product) => product.stock === 0).length;
  const number = new Intl.NumberFormat("sv-SE");

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Produktkontoret, startsida">
          <span className="brand-mark">p.</span>produktkontoret
          <span className="brand-dot">®</span>
        </a>
        <span className="workspace">Produktadministration</span>
        <span className="avatar" aria-label="Arbetsyta">
          PK
        </span>
      </header>

      <main>
        <div className="page-heading">
          <div>
            <p className="eyebrow">DIN PRODUKTKATALOG</p>
            <h1>Ordning på sortimentet.</h1>
            <p className="intro">
              Alla dina produkter. Ett ställe att hålla koll.
            </p>
          </div>
          <button
            className="primary"
            onClick={() => nameInput.current?.focus()}
          >
            <span aria-hidden="true">＋</span> Lägg till produkt
          </button>
        </div>

        <section className="overview" aria-label="Översikt">
          <div className="stat">
            <span>Produkter</span>
            <strong>{loading ? "—" : number.format(products.length)}</strong>
            <small>I din katalog</small>
          </div>
          <div className="stat">
            <span>Enheter i lager</span>
            <strong>
              {loading
                ? "—"
                : number.format(
                    products.reduce((sum, product) => sum + product.stock, 0),
                  )}
            </strong>
            <small>Totalt lagersaldo</small>
          </div>
          <div className="stat">
            <span>Slut i lager</span>
            <strong>{loading ? "—" : number.format(outOfStock)}</strong>
            <small>Produkter utan lagersaldo</small>
          </div>
          <div className="overview-note">
            <span className="note-symbol" aria-hidden="true">
              ✳
            </span>
            <p>
              Ett välskött sortiment
              <br />
              börjar med en bra överblick.
            </p>
          </div>
        </section>

        {error && (
          <div role="alert" className="message error">
            {error}
          </div>
        )}
        <div role="status" className={notice ? "message success" : "sr-only"}>
          {notice}
        </div>

        <div className="content-grid">
          <section className="catalog" aria-labelledby="catalog-title">
            <div className="section-heading">
              <h2 id="catalog-title">
                Produkter <span className="count">{products.length}</span>
              </h2>
              <button
                className="text-button"
                onClick={() => void loadProducts()}
                disabled={loading || saving || deleting}
              >
                Uppdatera
              </button>
            </div>
            <div className="toolbar">
              <input
                aria-label="Sök produkter"
                type="search"
                placeholder="Sök efter produktnamn…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <select
                aria-label="Filtrera efter lagerstatus"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
              >
                <option value="all">Alla produkter</option>
                <option value="empty">Slut i lager</option>
              </select>
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Produkt</th>
                    <th>Pris</th>
                    <th>Lager</th>
                    <th>
                      <span className="sr-only">Åtgärder</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {!loading &&
                    filtered.map((product) => (
                      <tr key={product.id}>
                        <td>
                          <div className="product-cell">
                            <span
                              className="product-monogram"
                              aria-hidden="true"
                            >
                              {product.name.slice(0, 2).toLocaleUpperCase("sv")}
                            </span>
                            <div>
                              <strong>{product.name}</strong>
                              <small>
                                #{String(product.id).padStart(4, "0")}
                              </small>
                            </div>
                          </div>
                        </td>
                        <td className="numeric">
                          {number.format(product.price)}
                        </td>
                        <td>
                          <span
                            className={
                              product.stock === 0 ? "stock empty" : "stock"
                            }
                          >
                            {number.format(product.stock)} st
                          </span>
                        </td>
                        <td>
                          <button
                            className="delete-button"
                            aria-label={`Ta bort ${product.name}`}
                            onClick={() => confirmDelete(product)}
                            disabled={saving || deleting || loading}
                          >
                            Ta bort
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            {loading && (
              <div className="empty-state" role="status">
                Hämtar produkter…
              </div>
            )}
            {!loading && products.length === 0 && (
              <div className="empty-state">
                <span className="empty-icon" aria-hidden="true">
                  ＋
                </span>
                <h3>Plats för ditt sortiment.</h3>
                <p>Lägg till din första produkt i formuläret bredvid.</p>
              </div>
            )}
            {!loading && products.length > 0 && filtered.length === 0 && (
              <div className="empty-state">
                <h3>Inga produkter hittades</h3>
                <p>Prova ett annat namn eller ändra lagerfiltret.</p>
              </div>
            )}
            <div className="table-footer">
              {loading
                ? "Hämtar katalogen"
                : `Visar ${filtered.length} av ${products.length} produkter`}
            </div>
          </section>

          <aside className="create-panel" aria-labelledby="create-title">
            <span className="form-symbol" aria-hidden="true">
              ＋
            </span>
            <h2 id="create-title">Något nytt på hyllan?</h2>
            <p>Lägg till en produkt i ditt sortiment.</p>
            <form onSubmit={(event) => void createProduct(event)}>
              <label htmlFor="name">Produktnamn</label>
              <input
                ref={nameInput}
                id="name"
                name="name"
                placeholder="T.ex. Trådlöst tangentbord"
                required
                maxLength={255}
                disabled={saving}
              />
              <div className="field-row">
                <div>
                  <label htmlFor="price">Pris</label>
                  <input
                    id="price"
                    name="price"
                    type="number"
                    placeholder="0"
                    min={0}
                    max={2147483647}
                    step={1}
                    required
                    disabled={saving}
                  />
                </div>
                <div>
                  <label htmlFor="stock">Antal i lager</label>
                  <input
                    id="stock"
                    name="stock"
                    type="number"
                    placeholder="0"
                    min={0}
                    max={2147483647}
                    step={1}
                    required
                    disabled={saving}
                  />
                </div>
              </div>
              <p className="field-hint">
                Pris och lagersaldo anges som hela tal.
              </p>
              <button
                className="primary submit"
                type="submit"
                disabled={saving || loading}
              >
                {saving ? "Lägger till…" : "Lägg till produkt"}
              </button>
            </form>
          </aside>
        </div>
        <footer>
          <span>produktkontoret</span>
          <span>Byggt för att hålla ordning.</span>
        </footer>
      </main>

      <dialog
        ref={dialog}
        aria-labelledby="delete-title"
        onCancel={(event) => {
          if (deleting) event.preventDefault();
        }}
      >
        <h2 id="delete-title">Ta bort produkten?</h2>
        <p>
          Vill du ta bort <strong>{selected?.name}</strong> från sortimentet?
          Produkten tas bort permanent.
        </p>
        <div className="dialog-actions">
          <button onClick={() => dialog.current?.close()} disabled={deleting}>
            Avbryt
          </button>
          <button
            className="danger"
            onClick={() => void deleteProduct()}
            disabled={deleting}
          >
            {deleting ? "Tar bort…" : "Ta bort produkt"}
          </button>
        </div>
      </dialog>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
