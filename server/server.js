import dotenv from "dotenv";
dotenv.config();
app.post("/generate", async (req, res) => {
  try {
    const { idea } = req.body;

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const result = await model.generateContent({
      contents: [
        {
          role: "user",
          parts: [{ text: idea }],
        },
      ],
    });

    const text = result.response.text();

    res.json({ text });

  } catch (err) {
    console.error("ERROR:", err);
    res.status(500).json({ error: "Failed" });
  }
});