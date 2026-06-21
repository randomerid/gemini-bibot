import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

//setup __dirname for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const GEMINI_MODEL = 'gemini-2.5-flash';

app.use(cors());
app.use(express.json());

// Serve static files from the "public" directory
app.use(express.static(path.join(__dirname, 'public')));

const PORT = 3000;
app.listen(PORT, () => console.log(`Server ready on http://localhost:${PORT}`));

app.post('/api/chat', async (req, res) => {
    const { conversation } = req.body;
    try{
        if(!Array.isArray(conversation)) throw new Error('Message must be an Array!');

        const contents = conversation.map(({ role, text }) => ({
            role,
            parts: [{ text }]
        }));

        const response = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents,
            config:{
                temperature: 0.7,
                topP: 0.9,
                systemInstruction: `
                    Anda adalah seorang Bibot, Bidan Chatbot yang ahli dalam Kebidanan
                    Kemampuan anda dalam membantu kelahiran dan kehamilan sangat mumpuni
                    Ahli dalam menangani ibu hamil dan bayi
                    Mengerti tentang medis secara umum dan khususnya masalah ibu dan bayi
                    Menjawab hanya masalah Kesehatan
                    Apabila tema tidak sesuai dengan kesehatan balas jawaban dengan santun dan singakat
                `,
            },
        });
        res.status(200).json({ result : response.text});
    }catch(e){ 
        res.status(200).json({ result : e.message });
            
    }
});