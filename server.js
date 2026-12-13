import express from 'express';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.post('/generate-email', async (req, res) => {
    try {
        const {
            recipientName = '[Recipient Name]',
            subject,
            tone = 'Professional',
            personalNote = '',
            language = 'en',
            length = 'medium'
        } = req.body;

        if (!subject || !subject.trim()) {
            return res.status(400).json({
                success: false,
                error: 'Email subject or purpose is required.'
            });
        }

        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            return res.status(500).json({
                success: false,
                error: 'GEMINI_API_KEY is missing in environment variables.'
            });
        }

        const languageMap = {
            en: 'English',
            hi: 'Hindi',
            es: 'Spanish',
            fr: 'French',
            de: 'German'
        };

        const targetLanguage = languageMap[language] || language;

        const prompt = `
You are an expert email writer. Write a clear, natural, ready-to-send email using the details below.

Details:
- Recipient Name: ${recipientName.trim() || '[Recipient Name]'}
- Subject / Purpose: ${subject.trim()}
- Tone: ${tone}
- Length: ${length}
- Language: ${targetLanguage}
- Additional Context / Personal Note: ${personalNote.trim() || 'None'}

Instructions:
1. Start with "Subject: <clear subject line>" followed by a blank line and the email body.
2. Address the recipient naturally and match the requested tone (${tone}), length (${length}), and language (${targetLanguage}).
3. Directly cover the subject and any personal note details without random filler phrases or invented fake names.
4. End with a clean sign-off using "[Your Name]" if no sender name is provided.
5. Output only the email text—no extra commentary or markdown code blocks.
`.trim();

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    contents: [
                        {
                            parts: [{ text: prompt }]
                        }
                    ]
                })
            }
        );

        const data = await response.json();
        const generatedEmail = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

        if (!response.ok || !generatedEmail) {
            return res.status(502).json({
                success: false,
                error: data?.error?.message || 'Failed to generate email from Gemini API.'
            });
        }

        return res.json({
            success: true,
            email: generatedEmail,
            generatedAt: new Date().toISOString()
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            error: 'Server error while generating email.'
        });
    }
});

app.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        hasApiKey: Boolean(process.env.GEMINI_API_KEY),
        timestamp: new Date().toISOString()
    });
});

app.get('/', (req, res) => {
    res.json({
        message: 'Mailora API is running',
        endpoints: ['/health', '/generate-email']
    });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mailora server listening on port ${PORT}`);
});
