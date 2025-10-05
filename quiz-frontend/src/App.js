import React, { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [quizzes, setQuizzes] = useState([]);
  const [currentQuiz, setCurrentQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchQuizzes();
  }, []);

  const fetchQuizzes = async () => {
    try {
      const response = await fetch('http://localhost:4000/api/quizzes');
      const data = await response.json();
      setQuizzes(data);
    } catch (error) {
      console.error('Error fetching quizzes:', error);
    } finally {
      setLoading(false);
    }
  };

  const startQuiz = (quiz) => {
    setCurrentQuiz(quiz);
    setAnswers({});
    setResults(null);
  };

  const handleAnswer = (questionId, selectedIndex) => {
    setAnswers({ ...answers, [questionId]: selectedIndex });
  };

  const submitQuiz = async () => {
    try {
      const response = await fetch(`http://localhost:4000/api/quizzes/${currentQuiz.id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: Object.entries(answers).map(([questionId, selectedIndex]) => ({
            questionId,
            selectedIndex
          }))
        })
      });
      const data = await response.json();
      setResults(data);
    } catch (error) {
      console.error('Error submitting quiz:', error);
    }
  };

  const backToList = () => {
    setCurrentQuiz(null);
    setResults(null);
  };

  if (loading) return <div className="App">Loading...</div>;

  return (
    <div className="App">
      <header className="App-header">
        <h1>Quiz App</h1>
      </header>
      <main>
        {!currentQuiz ? (
          <div>
            <h2>Available Quizzes</h2>
            {quizzes.length === 0 ? (
              <p>No quizzes available.</p>
            ) : (
              <ul>
                {quizzes.map(quiz => (
                  <li key={quiz.id}>
                    <h3>{quiz.title}</h3>
                    <p>{quiz.questions.length} questions</p>
                    <button onClick={() => startQuiz(quiz)}>Start Quiz</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : results ? (
          <div>
            <h2>Results</h2>
            <p>Score: {results.correct}/{results.total} ({results.scorePercent}%)</p>
            <button onClick={backToList}>Back to Quizzes</button>
          </div>
        ) : (
          <div>
            <h2>{currentQuiz.title}</h2>
            {currentQuiz.questions.map((question, index) => (
              <div key={question.id}>
                <h3>Question {index + 1}: {question.text}</h3>
                {question.options.map((option, optIndex) => (
                  <label key={optIndex}>
                    <input
                      type="radio"
                      name={question.id}
                      value={optIndex}
                      checked={answers[question.id] === optIndex}
                      onChange={() => handleAnswer(question.id, optIndex)}
                    />
                    {option}
                  </label>
                ))}
              </div>
            ))}
            <button onClick={submitQuiz}>Submit Quiz</button>
            <button onClick={backToList}>Back to Quizzes</button>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
