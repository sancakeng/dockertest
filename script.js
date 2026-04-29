document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const sections = document.querySelectorAll('.app-section');
    const navLinks = document.querySelectorAll('.nav-link');
    const topicsContainer = document.getElementById('topics-container');
    const composeTopicsContainer = document.getElementById('compose-topics-container');
    const quizContainer = document.getElementById('quiz-container');
    const composeQuizContainer = document.getElementById('compose-quiz-container');
    const navLogo = document.getElementById('nav-logo');
    
    // Buttons
    const startLearningBtn = document.getElementById('start-learning-btn');
    const startTestBtn = document.getElementById('start-test-btn');
    
    // Stats
    const statLearned = document.getElementById('stat-learned');
    const statScore = document.getElementById('stat-score');

    // App State
    let currentState = {
        score: parseInt(localStorage.getItem('docker_score')) || 0,
        learnedCount: parseInt(localStorage.getItem('docker_learned')) || 0,
        currentQuizIndex: 0,
        quizScore: 0,
        activeQuestions: [],
        wrongQuestions: [],
        isReviewMode: false,
        currentQuizTarget: 'general' // 'general' or 'compose'
    };

    // Initialize
    updateStats();
    renderTopics();
    renderComposeTopics();

    // Navigation
    function showSection(sectionId) {
        sections.forEach(sec => {
            sec.classList.remove('active');
            if (sec.id === sectionId) sec.classList.add('active');
        });

        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.dataset.section === sectionId) link.classList.add('active');
        });

        if (sectionId === 'test') startQuiz('general');
        if (sectionId === 'compose-test') startQuiz('compose');
        
        window.scrollTo(0, 0);
    }

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            showSection(link.dataset.section);
        });
    });

    navLogo.addEventListener('click', () => showSection('home'));
    startLearningBtn.addEventListener('click', () => showSection('learn'));
    startTestBtn.addEventListener('click', () => showSection('test'));

    // Update Stats UI
    function updateStats() {
        statLearned.textContent = currentState.learnedCount;
        statScore.textContent = currentState.score;
        localStorage.setItem('docker_score', currentState.score);
        localStorage.setItem('docker_learned', currentState.learnedCount);
    }

    // Render Topics
    function renderTopics() {
        topicsContainer.innerHTML = '';
        dockerData.topics.forEach(topic => {
            const card = createTopicCard(topic);
            topicsContainer.appendChild(card);
        });
    }

    function renderComposeTopics() {
        composeTopicsContainer.innerHTML = '';
        dockerData.composeTopics.forEach(topic => {
            const card = createTopicCard(topic);
            composeTopicsContainer.appendChild(card);
        });
    }

    function createTopicCard(topic) {
        const card = document.createElement('div');
        card.className = 'topic-card';
        card.innerHTML = `
            <div class="topic-icon">${topic.icon}</div>
            <h3>${topic.title}</h3>
            <p>${topic.desc || topic.description}</p>
        `;
        card.addEventListener('click', () => {
            if (!card.classList.contains('learned')) {
                card.classList.add('learned');
                currentState.learnedCount++;
                updateStats();
            }
        });
        return card;
    }

    // Quiz Logic
    function startQuiz(type = 'general', questionsSet = null) {
        currentState.currentQuizIndex = 0;
        currentState.quizScore = 0;
        currentState.isReviewMode = !!questionsSet;
        currentState.currentQuizTarget = type;
        
        if (questionsSet) {
            currentState.activeQuestions = [...questionsSet];
        } else {
            // Pick based on type
            const pool = type === 'compose' ? dockerData.composeQuestions : dockerData.questions;
            currentState.activeQuestions = [...pool].sort(() => Math.random() - 0.5);
            currentState.wrongQuestions = [];
        }
        
        renderQuizQuestion();
    }

    function renderQuizQuestion() {
        const targetContainer = currentState.currentQuizTarget === 'compose' ? composeQuizContainer : quizContainer;
        const totalQuestions = currentState.activeQuestions.length;
        
        if (currentState.currentQuizIndex >= totalQuestions) {
            renderQuizResult(targetContainer);
            return;
        }

        const question = currentState.activeQuestions[currentState.currentQuizIndex];
        targetContainer.innerHTML = `
            <div class="quiz-card">
                <div class="quiz-header">
                    <span>${currentState.isReviewMode ? 'Hata Telafisi' : (currentState.currentQuizTarget === 'compose' ? 'Compose Testi' : 'Genel Test')} | Soru ${currentState.currentQuizIndex + 1} / ${totalQuestions}</span>
                    <span>Puan: ${currentState.quizScore}</span>
                </div>
                <h3 class="question-text">${question.question}</h3>
                <div class="options-list">
                    ${question.options.map((opt, i) => `
                        <button class="option-btn" data-index="${i}">${opt}</button>
                    `).join('')}
                </div>
                <div id="quiz-feedback"></div>
            </div>
        `;

        const buttons = targetContainer.querySelectorAll('.option-btn');
        buttons.forEach(btn => {
            btn.addEventListener('click', () => handleQuizAnswer(parseInt(btn.dataset.index), question.answer, targetContainer));
        });
    }

    function handleQuizAnswer(selectedIndex, correctIndex, targetContainer) {
        const buttons = targetContainer.querySelectorAll('.option-btn');
        const feedbackDiv = targetContainer.querySelector('#quiz-feedback');
        const question = currentState.activeQuestions[currentState.currentQuizIndex];
        
        buttons.forEach(btn => btn.disabled = true);

        if (selectedIndex === correctIndex) {
            buttons[selectedIndex].classList.add('correct');
            feedbackDiv.innerHTML = '<div class="feedback-msg correct">✅ Doğru! Harika.</div>';
            currentState.quizScore += 10;
            if (!currentState.isReviewMode) currentState.score += 5;
        } else {
            buttons[selectedIndex].classList.add('wrong');
            buttons[correctIndex].classList.add('correct');
            feedbackDiv.innerHTML = `<div class="feedback-msg wrong">❌ Yanlış! Doğru cevap: ${question.options[correctIndex]}</div>`;
            
            if (!currentState.isReviewMode) {
                currentState.wrongQuestions.push(question);
            }
        }

        updateStats();

        setTimeout(() => {
            currentState.currentQuizIndex++;
            renderQuizQuestion();
        }, 1500);
    }

    function renderQuizResult(targetContainer) {
        const totalPossible = currentState.activeQuestions.length * 10;
        const hasWrongs = currentState.wrongQuestions.length > 0;
        
        targetContainer.innerHTML = `
            <div class="quiz-card result-screen">
                <div class="result-icon">${currentState.quizScore === totalPossible ? '🏆' : '🎯'}</div>
                <h2>${currentState.isReviewMode ? 'Telafi Testi Bitti!' : 'Test Tamamlandı!'}</h2>
                <div class="result-score">${currentState.quizScore} / ${totalPossible}</div>
                <p>${hasWrongs && !currentState.isReviewMode ? 
                    `Toplam ${currentState.activeQuestions.length} soruda ${currentState.wrongQuestions.length} hata yaptın. Yanlışlarını tekrar çözerek pekiştirebilirsin!` : 
                    'Harika bir iş çıkardın! Bilgilerini başarıyla test ettin.'}</p>
                
                <div class="result-actions" style="display: flex; flex-direction: column; gap: 1rem; margin-top: 2rem;">
                    ${hasWrongs && !currentState.isReviewMode ? 
                        `<button class="btn btn-primary" id="review-wrongs">Yanlış Yaptığım Soruları Tekrar Çöz</button>` : ''}
                    <button class="btn btn-secondary" id="restart-quiz">Testi Yeniden Başlat</button>
                    <button class="btn btn-secondary" id="back-home">Ana Sayfaya Dön</button>
                </div>
            </div>
        `;
        
        const reviewBtn = targetContainer.querySelector('#review-wrongs');
        if (reviewBtn) {
            reviewBtn.addEventListener('click', () => {
                const wrongs = [...currentState.wrongQuestions];
                currentState.wrongQuestions = [];
                startQuiz(currentState.currentQuizTarget, wrongs);
            });
        }
        
        targetContainer.querySelector('#restart-quiz').addEventListener('click', () => startQuiz(currentState.currentQuizTarget));
        targetContainer.querySelector('#back-home').addEventListener('click', () => showSection('home'));
    }
});
