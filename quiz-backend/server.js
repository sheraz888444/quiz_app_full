const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const DATA_FILE = path.join(__dirname, 'data', 'quizzes.json');

async function readQuizzes() {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

async function writeQuizzes(quizzes) {
  await fs.mkdir(path.join(__dirname, 'data'), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(quizzes, null, 2), 'utf8');
}

app.get('/api/quizzes', async (req, res) => {
  try {
    const quizzes = await readQuizzes();
    const publicQuizzes = quizzes.map(q => ({
      id: q.id,
      title: q.title,
      questions: q.questions.map(({ id, text, options }) => ({ id, text, options }))
    }));
    res.json(publicQuizzes);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read quizzes' });
  }
});

app.get('/api/quizzes/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const quizzes = await readQuizzes();
    const quiz = quizzes.find(q => q.id === id);
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });
    const publicQuiz = {
      id: quiz.id,
      title: quiz.title,
      questions: quiz.questions.map(({ id, text, options }) => ({ id, text, options }))
    };
    res.json(publicQuiz);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read quiz' });
  }
});

app.post('/api/quizzes', async (req, res) => {
  try {
    const { title, questions } = req.body;
    if (!title || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ error: 'Invalid payload' });
    }
    const quizzes = await readQuizzes();
    const newQuiz = {
      id: uuidv4(),
      title,
      questions: questions.map(q => ({
        id: uuidv4(),
        text: q.text,
        options: q.options,
        answerIndex: q.answerIndex
      }))
    };
    quizzes.push(newQuiz);
    await writeQuizzes(quizzes);
    res.status(201).json({ id: newQuiz.id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create quiz' });
  }
});

app.post('/api/quizzes/:id/submit', async (req, res) => {
  try {
    const id = req.params.id;
    const { answers } = req.body;
    if (!Array.isArray(answers)) return res.status(400).json({ error: 'answers array required' });

    const quizzes = await readQuizzes();
    const quiz = quizzes.find(q => q.id === id);
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });

    let correct = 0;
    const results = [];

    for (const q of quiz.questions) {
      const submitted = answers.find(a => a.questionId === q.id);
      const selectedIndex = submitted ? submitted.selectedIndex : null;
      const isCorrect = selectedIndex === q.answerIndex;
      if (isCorrect) correct++;
      results.push({
        questionId: q.id,
        correctAnswerIndex: q.answerIndex,
        selectedIndex,
        isCorrect
      });
    }

    res.json({
      total: quiz.questions.length,
      correct,
      scorePercent: Math.round((correct / quiz.questions.length) * 100),
      results
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to grade quiz' });
  }
});

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Quiz backend running on port ${PORT}`));