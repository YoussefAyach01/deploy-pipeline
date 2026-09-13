import express from "express";
import { nanoid } from "nanoid";
import { pool, migrate } from "./db.js";

const app = express();
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/links", async (req, res) => {
  const { url } = req.body as { url?: unknown };

  if (typeof url !== "string" || !isValidUrl(url)) {
    res.status(400).json({ error: "Body must include a valid absolute 'url' string" });
    return;
  }

  const code = nanoid(7);
  await pool.query("INSERT INTO links (code, url) VALUES ($1, $2)", [code, url]);
  res.status(201).json({ code, shortUrl: `${req.protocol}://${req.get("host")}/${code}` });
});

app.get("/:code", async (req, res) => {
  const { rows } = await pool.query<{ url: string }>(
    "SELECT url FROM links WHERE code = $1",
    [req.params.code],
  );

  if (rows.length === 0) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  res.redirect(302, rows[0].url);
});

function isValidUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

const port = Number(process.env.PORT ?? 3000);

migrate()
  .then(() => {
    app.listen(port, () => {
      console.log(`deploy-pipeline listening on :${port}`);
    });
  })
  .catch((err: unknown) => {
    console.error("Failed to run migrations", err);
    process.exit(1);
  });
