require('dotenv').config();
const express = require('express');
const path = require('path');
const { OpenAI } = require('openai');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Initialize OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Initialize Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
let supabase = null;

if (supabaseUrl && supabaseUrl.startsWith('http') && supabaseServiceKey) {
  try {
    supabase = createClient(supabaseUrl, supabaseServiceKey);
  } catch (err) {
    console.error('Supabase Initialization Error:', err.message);
  }
}

if (!process.env.OPENAI_API_KEY) {
  console.warn('WARNING: OPENAI_API_KEY is missing. Analysis will fail.');
}
if (!supabase) {
  console.warn('WARNING: Supabase credentials missing. Logs will not be saved.');
}

// API Routes
app.post('/api/analyze', async (req, res) => {
  const { text } = req.body;

  // Validation
  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    return res.status(400).json({ error: '분석할 텍스트를 입력해주세요.' });
  }

  if (text.length > 1000) {
    return res.status(400).json({ error: '텍스트는 최대 1000자까지 입력 가능합니다.' });
  }

  try {
    // OpenAI Analysis with Structured Output
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini", // Efficient and supports structured outputs
      messages: [
        {
          role: "system",
          content: "너는 한국어 텍스트 감성 분석기다. 사용자 텍스트를 positive, negative, neutral 중 하나로 분류한다. confidence는 0부터 100 사이의 정수로 작성한다. reason은 한국어로 한 문장만 작성한다. 과장하지 말고 텍스트 근거만 사용한다."
        },
        {
          role: "user",
          content: text
        }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "sentiment_analysis",
          schema: {
            type: "object",
            properties: {
              sentiment: { type: "string", enum: ["positive", "negative", "neutral"] },
              confidence: { type: "integer" },
              reason: { type: "string" }
            },
            required: ["sentiment", "confidence", "reason"],
            additionalProperties: false
          },
          strict: true
        }
      }
    });

    const result = JSON.parse(completion.choices[0].message.content);

    // Save to Supabase (Async, don't block response)
    if (supabase) {
      supabase
        .from('sentiment_logs')
        .insert([
          {
            input_text: text,
            sentiment: result.sentiment,
            confidence: result.confidence,
            reason: result.reason
          }
        ])
        .then(({ error }) => {
          if (error) console.error('Supabase Save Error:', error.message);
        });
    }

    res.json(result);

  } catch (error) {
    console.error('Analysis Error:', error);
    res.status(500).json({ 
      error: '분석 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요.',
      details: error.message 
    });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
