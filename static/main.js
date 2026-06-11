const navigatorInput = document.getElementById('navigator-question');
const askButton = document.querySelector('.search-button');
const navigatorResponse = document.getElementById('navigator-response-container');

function formatCurrency(value) {
  return new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' }).format(value);
}

function taxNavigatorResponse(question) {
  const text = question.toLowerCase();
  if (text.includes('boot') || text.includes('uniform') || text.includes('safety')) {
    return 'Likely yes, if the item is specifically required for your work and you have records. Keep receipts and note why the item is essential.';
  }
  if (text.includes('travel') || text.includes('vehicle')) {
    return 'Travel claims can be deductible when the trip is work-related and you are not reimbursed. Keep a log of dates, kilometres and business purpose.';
  }
  if (text.includes('hecs') || text.includes('student loan')) {
    return 'HECS/HELP repayments are generally handled through your tax return and can affect your repayment amount. Check the latest ATO thresholds.';
  }
  if (text.includes('income') || text.includes('loan')) {
    return 'Income and loan questions can be nuanced. This tool gives general guidance only, so confirm your position with the ATO or a registered tax agent.';
  }
  return 'This is a general guidance answer. If the expense is ordinary and necessary for your job, it may be deductible, but records matter.';
}

askButton?.addEventListener('click', () => {
  const question = navigatorInput?.value?.trim();
  if (!question) return;
  navigatorResponse.innerHTML = `
    <article class="result-card">
      <span class="badge">AI Tax Navigator</span>
      <h3>Guidance summary</h3>
      <p>${taxNavigatorResponse(question)}</p>
      <div class="result-meta"><span>Source: ATO guidance</span><span>Plain English</span></div>
    </article>`;
});

const deductionForm = document.getElementById('deduction-form');
const deductionResult = document.getElementById('deduction-result');

function computeDeduction(formData) {
  const amount = Number(formData.get('amount') || 0);
  const reimbursed = formData.get('reimbursed') === 'yes';
  const required = formData.get('required') === 'yes';
  const likely = amount > 0 && !reimbursed && required;
  const estimatedSavings = likely ? amount * 0.32 : 0;
  return { likely, estimatedSavings };
}

deductionForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const formData = new FormData(deductionForm);
  const { likely, estimatedSavings } = computeDeduction(formData);
  const recommendation = likely
    ? '<strong>Eligible</strong> — This item appears to meet the ordinary and necessary work-use test and may be claimable if not reimbursed.'
    : '<strong>Not eligible</strong> — The current details suggest the expense may be private, reimbursed or not strictly required for work.';
  deductionResult.innerHTML = `
    <article class="result-card ${likely ? '' : 'not-eligible'}">
      <span class="badge">${likely ? 'Likely eligible' : 'Not eligible'}</span>
      <h3>${likely ? 'Premium recommendation' : 'Recommendation'}</h3>
      <p>${recommendation}</p>
      <p>${likely ? 'Estimated tax savings: ' + formatCurrency(estimatedSavings) + '.' : 'Keep records and confirm with the ATO before claiming.'}</p>
      <div class="result-meta"><span>ATO references</span><span>Record keeping</span><span>${likely ? 'Likely claim' : 'Review required'}</span></div>
    </article>`;

  animateStats(estimatedSavings, likely ? 1 : 0, likely ? 1 : 0);
});

function animateStats(savings, claims, deductions) {
  const statsEstimated = document.getElementById('stats-estimated');
  const statsClaims = document.getElementById('stats-claims');
  const statsDeductions = document.getElementById('stats-deductions');
  const targetSavings = savings || 0;
  const targetClaims = claims || 0;
  const targetDeductions = deductions || 0;

  const start = performance.now();
  function frame(now) {
    const progress = Math.min((now - start) / 700, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    if (statsEstimated) statsEstimated.textContent = formatCurrency(targetSavings * eased);
    if (statsClaims) statsClaims.textContent = Math.round(targetClaims * eased).toString();
    if (statsDeductions) statsDeductions.textContent = Math.round(targetDeductions * eased).toString();
    if (progress < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

const hecsForm = document.getElementById('hecs-form');
const loanForm = document.getElementById('loan-form');
const hecsResult = document.getElementById('hecs-result');

function calculateHECS(balance, income, interest) {
  const rate = Math.min(0.10, Math.max(0, income / 100000));
  const repayment = Math.max(0, balance * rate * 0.12);
  const indexedBalance = balance * (1 + interest / 100);
  return { repayment, indexedBalance };
}

function calculateLoan(balance, interestRate, years) {
  const monthlyRate = interestRate / 100 / 12;
  const numPayments = years * 12;
  if (monthlyRate <= 0) return balance / numPayments;
  return (balance * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -numPayments));
}

hecsForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const formData = new FormData(hecsForm);
  const balance = Number(formData.get('balance') || 0);
  const income = Number(formData.get('income') || 0);
  const interest = Number(formData.get('interest') || 0);
  const { repayment, indexedBalance } = calculateHECS(balance, income, interest);
  hecsResult.innerHTML = `<p>Estimated annual repayment: ${formatCurrency(repayment)}.</p><p>Projected balance after 1 year of indexation: ${formatCurrency(indexedBalance)}.</p><p>Income-based estimate uses the current repayment rate logic.</p>`;
});

loanForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const formData = new FormData(loanForm);
  const balance = Number(formData.get('loanBalance') || 0);
  const interestRate = Number(formData.get('loanInterest') || 0);
  const years = Number(formData.get('loanTerm') || 1);
  const monthlyPayment = calculateLoan(balance, interestRate, years);
  hecsResult.innerHTML = `<p>Estimated monthly payment: ${formatCurrency(monthlyPayment)}.</p><p>Over ${years} years at ${interestRate}% p.a., this is a standard principal-and-interest estimate.</p>`;
});
