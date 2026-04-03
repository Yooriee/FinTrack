import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { Configuration, PlaidApi, PlaidEnvironments, Products, CountryCode } from "plaid";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());

// Plaid Configuration
const configuration = new Configuration({
  basePath: PlaidEnvironments[process.env.PLAID_ENV || "sandbox"],
  baseOptions: {
    headers: {
      "PLAID-CLIENT-ID": process.env.PLAID_CLIENT_ID,
      "PLAID-SECRET": process.env.PLAID_SECRET,
    },
  },
});

const plaidClient = new PlaidApi(configuration);

// Plaid Routes
app.post("/api/create_link_token", async (req, res) => {
  try {
    const { userId } = req.body;
    const response = await plaidClient.linkTokenCreate({
      user: { client_user_id: userId },
      client_name: "FinTrack Neon",
      products: (process.env.PLAID_PRODUCTS || "auth,transactions").split(",") as Products[],
      country_codes: (process.env.PLAID_COUNTRY_CODES || "US").split(",") as CountryCode[],
      language: "en",
    });
    res.json(response.data);
  } catch (error: any) {
    console.error("Plaid Error:", error.response?.data || error.message);
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/exchange_public_token", async (req, res) => {
  try {
    const { public_token } = req.body;
    const response = await plaidClient.itemPublicTokenExchange({
      public_token,
    });
    const accessToken = response.data.access_token;
    const itemId = response.data.item_id;
    // In a real app, you'd store these securely in Firestore associated with the user
    res.json({ access_token: accessToken, item_id: itemId });
  } catch (error: any) {
    console.error("Plaid Error:", error.response?.data || error.message);
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/get_transactions", async (req, res) => {
  try {
    const { access_token, start_date, end_date } = req.body;
    const response = await plaidClient.transactionsGet({
      access_token,
      start_date,
      end_date,
    });
    res.json(response.data);
  } catch (error: any) {
    console.error("Plaid Error:", error.response?.data || error.message);
    res.status(500).json({ error: error.message });
  }
});

// Currency Conversion (Simple Proxy or direct if key provided)
app.get("/api/exchange_rates", async (req, res) => {
  try {
    const base = req.query.base || "USD";
    const apiKey = process.env.EXCHANGE_RATE_API_KEY;
    if (!apiKey) {
      // Fallback mock rates if no key
      return res.json({
        base,
        rates: {
          USD: 1,
          EUR: 0.92,
          GBP: 0.79,
          PHP: 56.2,
          JPY: 151.5
        }
      });
    }
    const response = await fetch(`https://v6.exchangerate-api.com/v6/${apiKey}/latest/${base}`);
    const data = await response.json();
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
