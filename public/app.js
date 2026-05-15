document.addEventListener('DOMContentLoaded', () => {
    const inputText = document.getElementById('inputText');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const charCount = document.getElementById('charCount');
    const loading = document.getElementById('loading');
    const errorBox = document.getElementById('errorBox');
    const errorMessage = document.getElementById('errorMessage');
    const resultCard = document.getElementById('resultCard');
    const sentimentBadge = document.getElementById('sentimentBadge');
    const confidenceValue = document.getElementById('confidenceValue');
    const confidenceBar = document.getElementById('confidenceBar');
    const reasonText = document.getElementById('reasonText');

    // Update character count
    inputText.addEventListener('input', () => {
        const length = inputText.value.length;
        charCount.textContent = `${length}/1000`;
    });

    // Handle analysis
    analyzeBtn.addEventListener('click', async () => {
        const text = inputText.value.trim();

        if (!text) {
            showError('분석할 텍스트를 입력해주세요.');
            return;
        }

        // UI Reset
        hideError();
        hideResult();
        showLoading();
        analyzeBtn.disabled = true;
        analyzeBtn.textContent = '분석 중...';

        try {
            const response = await fetch('/api/analyze', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ text })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || '분석 중 오류가 발생했습니다.');
            }

            displayResult(data);
        } catch (error) {
            showError(error.message);
        } finally {
            hideLoading();
            analyzeBtn.disabled = false;
            analyzeBtn.textContent = '분석하기';
        }
    });

    function showLoading() {
        loading.classList.remove('hidden');
    }

    function hideLoading() {
        loading.classList.add('hidden');
    }

    function showError(message) {
        errorMessage.textContent = message;
        errorBox.classList.remove('hidden');
    }

    function hideError() {
        errorBox.classList.add('hidden');
    }

    function showResult() {
        resultCard.classList.remove('hidden');
    }

    function hideResult() {
        resultCard.classList.add('hidden');
    }

    function displayResult(data) {
        const { sentiment, confidence, reason } = data;

        // Sentiment conversion
        const sentimentMap = {
            'positive': { text: '긍정', class: 'badge-positive' },
            'negative': { text: '부정', class: 'badge-negative' },
            'neutral': { text: '중립', class: 'badge-neutral' }
        };

        const result = sentimentMap[sentiment] || { text: '알 수 없음', class: 'badge-neutral' };

        sentimentBadge.textContent = result.text;
        sentimentBadge.className = `badge ${result.class}`;
        
        confidenceValue.textContent = `${confidence}%`;
        confidenceBar.style.width = `${confidence}%`;
        
        reasonText.textContent = reason;

        showResult();
        
        // Scroll to result
        resultCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
});
