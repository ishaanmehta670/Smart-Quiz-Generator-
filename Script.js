class QuizGenerator {
            constructor() {
                document.getElementById("play-again-btn")
                    .addEventListener("click", () => {
                        this.showSection("setup-section");
                        document.getElementById("score-section").classList.add("hidden");
                    });
                this.timer = null;
                this.timeLeft = 30;
                this.selectedSubject = null;
                this.currentQuiz = null;
                this.userAnswers = {};
                this.model = "meta-llama/llama-4-maverick:free";
                this.init();
            }

            startTimer() {
                this.timeLeft = 60;
                document.getElementById("timer").innerText = `Time Left: ${this.timeLeft}s`;

                this.timer = setInterval(() => {
                    this.timeLeft--;
                    document.getElementById("timer").innerText =
                        `Time Left: ${this.timeLeft}s`;

                    if (this.timeLeft <= 0) {
                        clearInterval(this.timer);
                        this.submitQuiz();
                    }
                }, 1000);
            }

            init() {
                this.bindEvents();
                this.initializeTheme();
            }

            initializeTheme() {
                const savedTheme = localStorage.getItem('quiz-theme') || 'light';
                this.setTheme(savedTheme);
            }

            setTheme(theme) {
                document.body.setAttribute('data-theme', theme);
                const themeIcon = document.getElementById('themeIcon');
                const themeText = document.getElementById('themeText');

                if (theme === 'dark') {
                    themeIcon.textContent = '☀️';
                    themeText.textContent = 'Light';
                } else {
                    themeIcon.textContent = '🌙';
                    themeText.textContent = 'Dark';
                }

                localStorage.setItem('quiz-theme', theme);
            }

            toggleTheme() {
                const currentTheme = document.body.getAttribute('data-theme');
                const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
                this.setTheme(newTheme);
            }

            bindEvents() {
                // Theme toggle
                document.getElementById('themeToggle').addEventListener('click', () => {
                    this.toggleTheme();
                });

                // Subject selection
                document.querySelectorAll('.subject-card').forEach(card => {
                    card.addEventListener('click', (e) => {
                        this.selectSubject(e.currentTarget);
                    });
                });

                // Generate quiz button
                document.getElementById('generateQuiz').addEventListener('click', () => {
                    this.generateQuiz();
                });

                // Submit quiz button
                document.getElementById('submitQuiz').addEventListener('click', () => {
                    this.submitQuiz();
                });
            }

            selectSubject(card) {
                document.querySelectorAll('.subject-card').forEach(c => c.classList.remove('selected'));
                card.classList.add('selected');
                this.selectedSubject = card.dataset.subject;
                document.getElementById('generateQuiz').disabled = false;
            }

            async generateQuiz() {
                if (!this.selectedSubject) return;

                const difficultyMap = {
                    beginner: "easy",
                    intermediate: "medium",
                    advanced: "hard",
                    expert: "hard"
                };

                const categoryMap = {
                    "computer-science": 18,
                    "history": 23,
                    "political-science": 24,
                    "mathematics": 19,
                    "biology": 17,
                    "physics": 17,
                    "chemistry": 17,
                    "literature": 10
                };

                const difficulty = difficultyMap[document.getElementById('difficulty').value];
                const numQuestions = parseInt(document.getElementById('numQuestions').value);
                const category = categoryMap[this.selectedSubject] || 9;

                this.showSection('loading-section');

                try {
                    const url = `https://opentdb.com/api.php?amount=${numQuestions}&category=${category}&difficulty=${difficulty}&type=multiple`;

                    console.log("API URL:", url);

                    const response = await fetch(url);
                    const data = await response.json();

                    console.log("API Data:", data);

                    if (data.response_code !== 0) {
                        throw new Error("No questions available.");
                    }

                    this.currentQuiz = {
                        subject: this.selectedSubject,
                        difficulty: difficulty,
                        questions: data.results.map(q => {

                            const allAnswers = [
                                ...q.incorrect_answers,
                                q.correct_answer
                            ];

                            const shuffled = this.shuffle(allAnswers);

                            return {
                                question: this.decodeHTML(q.question),
                                options: shuffled.map(a => this.decodeHTML(a)),
                                correct: shuffled.indexOf(q.correct_answer)
                            };
                        })
                    };

                    console.log("Current Quiz Created:", this.currentQuiz);

                    this.renderQuiz();                 // 🔥 VERY IMPORTANT
                    this.showSection('quiz-section');  // 🔥 VERY IMPORTANT
                    this.startTimer();

                } catch (error) {
                    console.error(error);
                    alert("Failed to load quiz.");
                    this.showSection('setup-section');
                }
            }

            renderQuiz() {
                console.log("renderQuiz is running");
                console.log(this.currentQuiz);
                const quizContent = document.getElementById('quiz-content');
                quizContent.innerHTML = '';

                this.currentQuiz.questions.forEach((q, index) => {
                    const questionDiv = document.createElement('div');
                    questionDiv.className = 'question-card';
                    questionDiv.innerHTML = `
                    <div class="question-title">Question ${index + 1}: ${q.question}</div>
                    <div class="options">
                        ${q.options.map((option, optIndex) => `
                            <div class="option" data-question="${index}" data-option="${optIndex}">
                                ${String.fromCharCode(65 + optIndex)}. ${option}
                            </div>
                        `).join('')}
                    </div>
                `;
                    quizContent.appendChild(questionDiv);
                });

                document.querySelectorAll('.option').forEach(option => {
                    option.addEventListener('click', (e) => {
                        this.selectOption(e.currentTarget);
                    });
                });

                this.userAnswers = {};
            }

            selectOption(optionEl) {
                const questionIndex = parseInt(optionEl.dataset.question);
                const optionIndex = parseInt(optionEl.dataset.option);

                document.querySelectorAll(`[data-question="${questionIndex}"]`).forEach(opt => {
                    opt.classList.remove('selected');
                });

                optionEl.classList.add('selected');
                this.userAnswers[questionIndex] = optionIndex;
            }

            submitQuiz() {
                let score = 0;

                this.currentQuiz.questions.forEach((question, index) => {
                    const selected = document.querySelector(`input[name="question${index}"]:checked`);

                    if (selected) {
                        const userAnswer = selected.value;
                        const correctAnswer = question.options[question.correct];

                        if (userAnswer === correctAnswer) {
                            score++;
                        }
                    }
                });

                document.getElementById("final-score").innerText =
                    `Your Score: ${score}/${this.currentQuiz.questions.length}`;

                this.showSection("score-section");
            }

            getScoreMessage(percentage) {
                if (percentage >= 90) return "Outstanding! 🌟";
                if (percentage >= 80) return "Great job! 👏";
                if (percentage >= 70) return "Good work! 👍";
                if (percentage >= 60) return "Not bad, keep practicing! 📚";
                return "Keep studying, you'll get there! 💪";
            }

            goHome() {
                // Reset quiz state
                this.selectedSubject = null;
                this.currentQuiz = null;
                this.userAnswers = {};

                // Reset UI
                document.querySelectorAll('.subject-card').forEach(c => c.classList.remove('selected'));
                document.getElementById('generateQuiz').disabled = true;
                document.getElementById('difficulty').value = 'intermediate';
                document.getElementById('numQuestions').value = '5';
                document.getElementById('focusArea').value = '';
                document.getElementById('submitQuiz').style.display = 'block';

                // Clear any existing errors
                document.querySelectorAll('.error').forEach(error => error.remove());

                // Show home section
                this.showSection('setup-section');
            }

            showSection(sectionId) {
                document.getElementById('setup-section').classList.add('hidden');
                document.getElementById('quiz-section').classList.add('hidden');
                document.getElementById('loading-section').classList.add('hidden');
                document.getElementById('score-section').classList.add('hidden');

                document.getElementById(sectionId).classList.remove('hidden');
            }

            showError(message) {
                const errorDiv = document.createElement('div');
                errorDiv.className = 'error';
                errorDiv.textContent = message;
                document.querySelector('.main-card').prepend(errorDiv);
                setTimeout(() => errorDiv.remove(), 5000);
            }
            shuffle(array) {
                for (let i = array.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [array[i], array[j]] = [array[j], array[i]];
                }
                return array;
            }
            decodeHTML(html) {
                const txt = document.createElement("textarea");
                txt.innerHTML = html;
                return txt.value;
            }
            showScore(score) {
                document.getElementById("score-section").classList.remove("hidden");

                document.getElementById("final-score").innerText =
                    `Your Score: ${score}/${this.currentQuiz.questions.length}`;
            }
        }

        let quizGenerator;
        document.addEventListener('DOMContentLoaded', () => {
            quizGenerator = new QuizGenerator();
        });
        function decodeHTML(html) {
    const txt = document.createElement("textarea");
    txt.innerHTML = html;
    return txt.value;
}
function checkAnswer(selectedAnswer) {
    const correct = decodeHTML(questions[currentQuestionIndex].correct_answer);

    if (selectedAnswer === correct) {
        score++;
    }
}
function checkAnswer() {
    let score = 0;  // ❌ resets every time
}
let score = 0;  // ✅ global

function checkAnswer(answer) {
    if (answer === correctAnswer) {
        score++;
    }
}

