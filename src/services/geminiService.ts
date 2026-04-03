import { GoogleGenAI } from "@google/genai";
import { Transaction, Budget } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const generateSpendingInsights = async (transactions: Transaction[]) => {
  if (transactions.length === 0) return "No transactions yet. Add some to get AI insights!";

  const summary = transactions.map(t => ({
    type: t.type,
    amount: t.amount,
    category: t.category,
    date: t.date,
    note: t.note
  }));

  const prompt = `
    Analyze the following financial transactions and provide 3-4 concise, actionable insights or trends.
    Focus on spending patterns, category comparisons, and potential savings.
    Format the response as a simple list of bullet points.
    Keep it encouraging and professional.
    
    Transactions:
    ${JSON.stringify(summary.slice(0, 50))} // Limit to recent 50 for context
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction: "You are a helpful financial advisor AI. Provide short, punchy insights about spending habits based on transaction data.",
      }
    });

    return response.text || "Unable to generate insights at this time.";
  } catch (error) {
    console.error("Error generating insights:", error);
    return "Our AI advisor is currently unavailable. Please try again later.";
  }
};

export const generateSmartInsights = async (currentTransactions: Transaction[], previousTransactions: Transaction[], budgets: Budget[]) => {
  const currentTotal = currentTransactions.reduce((acc, t) => acc + (t.type === 'expense' ? t.amount : 0), 0);
  const previousTotal = previousTransactions.reduce((acc, t) => acc + (t.type === 'expense' ? t.amount : 0), 0);
  
  const categoryTrends = currentTransactions.reduce((acc: any, t) => {
    if (t.type === 'expense') {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
    }
    return acc;
  }, {});

  const prevCategoryTrends = previousTransactions.reduce((acc: any, t) => {
    if (t.type === 'expense') {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
    }
    return acc;
  }, {});

  const prompt = `You are a financial advisor. Analyze the following data and provide:
    1. A summary of spending trends (e.g., "You spent X% more/less than last month").
    2. Specific category alerts (e.g., "Food spending is up 20%").
    3. 3 actionable suggestions to save money based on these specific transactions.
    4. Budget adherence status.

    Current Month Expenses: ${currentTotal}
    Previous Month Expenses: ${previousTotal}
    Category Breakdown (Current): ${JSON.stringify(categoryTrends)}
    Category Breakdown (Previous): ${JSON.stringify(prevCategoryTrends)}
    Budgets: ${JSON.stringify(budgets)}
    
    Format the response in clean Markdown with emojis.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction: "You are a world-class financial analyst. Provide deep insights into spending trends and actionable saving advice.",
      }
    });

    return response.text || "Unable to generate smart insights at this time.";
  } catch (error) {
    console.error("Error generating smart insights:", error);
    return "Our AI advisor is currently unavailable. Please try again later.";
  }
};
