// ============================
// REFERÊNCIAS DAS TELAS
// ============================
const screens = {
  video: document.getElementById("videoScreen"),
  age: document.getElementById("ageScreen"),
  quiz: document.getElementById("quizScreen"),
  feedback: document.getElementById("feedbackScreen"),
  result: document.getElementById("resultScreen"),
  prize: document.getElementById("prizeScreen")
};

const questionEl = document.getElementById("question");
const optionsEl = document.getElementById("options");
const timeText = document.getElementById("timeText");
const timeProgress = document.getElementById("timeProgress");
const scoreEl = document.getElementById("score");
const feedbackTitle = document.getElementById("feedbackTitle");
const feedbackText = document.getElementById("feedbackText");
const prizeVideo = document.getElementById("prizeVideo");

const secretToggle = document.getElementById("secretToggle");
const startCTA = document.getElementById("startCTA");

// ============================
// BOTÕES DE ESCOLHA DE IDADE
// ============================
const btnMinor = document.getElementById("btnMinor");
const btnAdult = document.getElementById("btnAdult");

// ============================
// ÁUDIOS
// ============================
const audioIntro = new Audio("assets/audio/intro.mp3");
const audioTimer = new Audio("assets/audio/timer.mp3");
const audioCorrect = new Audio("assets/audio/correct.mp3");
const audioWrong = new Audio("assets/audio/wrong.mp3");

audioIntro.loop = true;
audioTimer.loop = false;
audioIntro.volume = 0.6;
audioTimer.volume = 0.7;
audioCorrect.volume = 0.8;
audioWrong.volume = 0.8;

// ============================
// VARIÁVEIS
// ============================
let current = 0;
let score = 0;
let timer;
let autoReturn;
let ageTimeout;
let questionTime = 15;
let selectedQuestions = [];
let usedCombos = { minor: [], adult: [] };
let standbyMode = false;
let secretClicks = 0;
let secretTimeout;
let audioUnlocked = false;

// ============================
// DESBLOQUEAR ÁUDIO (TOTEM)
// ============================
document.addEventListener("click", unlockAudio, { once: true });
function unlockAudio(){
  if(!audioUnlocked){
    audioIntro.play().catch(()=>{});
    audioUnlocked = true;
  }
}

// ============================
// FUNÇÕES GERAIS
// ============================
function showScreen(name){
  Object.values(screens).forEach(s => s.classList.remove("active"));
  screens[name].classList.add("active");
}
function shuffle(arr){
  return arr.sort(() => Math.random() - 0.5);
}

// ============================
// MOSTRAR TELA DE IDADE COM TIMEOUT
// ============================
function showAgeScreen(){
  showScreen("age");
  clearTimeout(ageTimeout);
  ageTimeout = setTimeout(resetToVideo, 20000); // volta para vídeo se não clicar
}

// ============================
// CLIQUE TELA INICIAL
// ============================
screens.video.addEventListener("click", function(){
  if(standbyMode) return;
  showAgeScreen();
});

// ============================
// BOTÃO SECRETO STANDBY
// ============================
secretToggle.addEventListener("click", function(e){
  e.stopPropagation();
  secretClicks++;
  clearTimeout(secretTimeout);
  secretTimeout = setTimeout(()=>{ secretClicks = 0; },2000);
  if(secretClicks >= 5){
    standbyMode = !standbyMode;
    startCTA.style.display = standbyMode ? "none" : "block";
    console.log(standbyMode ? "STANDBY ATIVADO" : "QUIZ ATIVADO");
    secretClicks = 0;
  }
});

// ============================
// START QUIZ
// ============================
function startQuiz(age){
  clearTimeout(ageTimeout); // limpa timeout da tela de idade
  clearInterval(timer);     // limpa qualquer timer ativo

  // pausa intro enquanto quiz está rodando
  if(!audioIntro.paused){
    audioIntro.pause();
    audioIntro.currentTime = 0;
  }

  questionTime = age === "minor" ? 20 : 15;

  selectedQuestions = pickUniqueQuestions(
    age === "minor" ? questionsMinor : questionsAdult,
    3,
    usedCombos[age]
  );

  usedCombos[age].push(selectedQuestions.map(q=>q.q).join("|"));

  current = 0;
  score = 0;

  showScreen("quiz");
  loadQuestion();
}

// ============================
// SELEÇÃO SEM REPETIR
// ============================
function pickUniqueQuestions(pool, count, used){
  let shuffled = shuffle([...pool]);
  let combo = shuffled.slice(0,count).map(q=>q.q).join("|");
  if(used.includes(combo)){
    return pickUniqueQuestions(pool,count,used);
  }
  return shuffled.slice(0,count);
}

// ============================
// CARREGAR PERGUNTA
// ============================
function loadQuestion(){
  clearInterval(timer);

  if(current >= selectedQuestions.length){
    return finishQuiz();
  }

  let t = questionTime;
  timeText.innerText = t;
  timeProgress.style.width = "100%";

  audioTimer.pause();
  audioTimer.currentTime = 0;
  audioTimer.play().catch(()=>{});

  const q = selectedQuestions[current];
  questionEl.innerText = q.q;
  optionsEl.innerHTML = "";

  shuffle([...q.o]).forEach(opt=>{
    const btn = document.createElement("button");
    btn.innerText = opt;
    btn.onclick = ()=>answer(opt, q.a);
    optionsEl.appendChild(btn);
  });

  timer = setInterval(()=>{
    t--;
    timeText.innerText = t;
    timeProgress.style.width = (t/questionTime*100)+"%";

    if(t<=0){
      clearInterval(timer);
      audioTimer.pause();
      audioWrong.currentTime = 0;
      audioWrong.play().catch(()=>{});
      showFeedback("timeout","⏰ Tempo esgotado! Resposta correta: "+q.a);
    }
  },1000);
}

// ============================
// RESPOSTA
// ============================
function answer(selected, correct){
  clearInterval(timer);
  audioTimer.pause();

  if(selected === correct){
    score++;
    audioCorrect.play().catch(()=>{});
    showFeedback("correct","✔ Resposta correta!");
  } else {
    audioWrong.currentTime = 0;
    audioWrong.play().catch(()=>{});
    showFeedback("wrong","❌ Resposta correta: "+correct);
  }
}

// ============================
// FEEDBACK
// ============================
function showFeedback(type,text){
  const card = screens.feedback.querySelector(".card");
  card.className = `card feedback ${type}`;

  feedbackTitle.innerText =
    type==="correct" ? "✔ Resposta correta!" :
    type==="wrong" ? "❌ Resposta incorreta!" :
    "⏰ Tempo esgotado!";

  feedbackText.innerText = text;

  showScreen("feedback");

  setTimeout(()=>{
    current++;
    showScreen("quiz");
    loadQuestion();
  },5000);
}

// ============================
// FINALIZA
// ============================
function finishQuiz(){
  clearInterval(timer);

  if(audioUnlocked && audioIntro.paused){
    audioIntro.currentTime = 0;
    audioIntro.play().catch(()=>{});
  }

  if(score >= 2){
    showScreen("prize");

    if(prizeVideo){
      prizeVideo.currentTime = 0;
      prizeVideo.play().catch(()=>{});
    }

    autoReturn = setTimeout(resetToVideo,60000);
  } else {
    scoreEl.innerText = `Você acertou ${score} de ${selectedQuestions.length}.`;
    showScreen("result");
    autoReturn = setTimeout(resetToVideo,30000);
  }
}

// ============================
// REINICIAR QUIZ
// ============================
function restartQuiz(){
  clearTimeout(autoReturn);
  clearInterval(timer);
  showAgeScreen(); // chama a tela de idade com timeout

  if(audioUnlocked && audioIntro.paused){
    audioIntro.currentTime = 0;
    audioIntro.play().catch(()=>{});
  }
}

// ============================
// RESET PARA TELA INICIAL
// ============================
function resetToVideo(){
  clearTimeout(autoReturn);
  clearTimeout(ageTimeout);
  clearInterval(timer);

  if(prizeVideo){
    prizeVideo.pause();
    prizeVideo.currentTime = 0;
  }

  showScreen("video");

  if(audioUnlocked && audioIntro.paused){
    audioIntro.currentTime = 0;
    audioIntro.play().catch(()=>{});
  }
}

// ============================
// ADICIONA EVENTOS PARA BOTÕES DE IDADE
// ============================
function initAgeButtons(){
  if(btnMinor) btnMinor.addEventListener("click", ()=>startQuiz("minor"));
  if(btnAdult) btnAdult.addEventListener("click", ()=>startQuiz("adult"));
}

// Inicializa botões da primeira vez
initAgeButtons();

// ============================
// BLOQUEIOS WINDOWS EXTRA
// ============================
document.addEventListener("keydown", function(e){
  if(e.key === "F11") e.preventDefault();
  if(e.key === "F12") e.preventDefault();
  if(e.ctrlKey && e.key.toLowerCase() === "w") e.preventDefault();
  if(e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "i") e.preventDefault();
  if(e.ctrlKey && (e.key === "+" || e.key === "-" || e.key === "=" || e.key === "0")){
    e.preventDefault();
  }
});

document.addEventListener("wheel", function(e){
  if(e.ctrlKey){
    e.preventDefault();
  }
}, { passive: false });

// ============================
// PERGUNTAS CRIANÇAS (30)
// ============================

const questionsMinor = [
{q:"O que o Sicoob é?",o:["Um supermercado","Um banco cooperativo","Uma fazenda"],a:"Um banco cooperativo"},
{q:"Qual desses é um valor do cooperativismo?",o:["Competição","Cooperação","Individualismo"],a:"Cooperação"},
{q:"O que nasce da terra?",o:["Tecnologia e alimentos","Somente máquinas","Apenas dinheiro"],a:"Tecnologia e alimentos"},
{q:"Para que serve economizar dinheiro?",o:["Para gastar tudo na hora","Para cuidar do futuro","Para esconder"],a:"Para cuidar do futuro"},
{q:"O Sicoob ajuda quem?",o:["Só adultos","Só empresas","Pessoas, famílias e produtores rurais"],a:"Pessoas, famílias e produtores rurais"},
{q:"Guardar dinheiro é importante porque:",o:["O dinheiro some se guardar","Ajuda a realizar sonhos","Só adultos precisam guardar"],a:"Ajuda a realizar sonhos"},
{q:"O que significa reciclar?",o:["Jogar lixo no chão","Reutilizar e separar o lixo corretamente","Misturar tudo"],a:"Reutilizar e separar o lixo corretamente"},
{q:"Qual atitude ajuda o meio ambiente?",o:["Deixar a torneira aberta","Jogar lixo na rua","Economizar água e energia"],a:"Economizar água e energia"},
{q:"O dinheiro pode ajudar o planeta?",o:["Não","Sim, quando usamos com consciência","Só empresas usam"],a:"Sim, quando usamos com consciência"},
{q:"Plantar árvores ajuda em quê?",o:["Só na sombra","No ar, no solo e no futuro","Apenas na paisagem"],a:"No ar, no solo e no futuro"},
{q:"O que acontece quando a gente guarda dinheiro?",o:["Ele estraga","Ele cresce com o tempo","Ele some"],a:"Ele cresce com o tempo"},
{q:"Qual atitude ajuda o planeta?",o:["Jogar lixo no chão","Economizar água e energia","Desperdiçar"],a:"Economizar água e energia"},
{q:"O Milhão gosta mais de quem:",o:["Gasta tudo","Planeja e cuida do futuro","Não se importa"],a:"Planeja e cuida do futuro"},
{q:"O que é poupar dinheiro?",o:["Gastar tudo","Guardar um pouco para depois","Perder dinheiro"],a:"Guardar um pouco para depois"},
{q:"Qual atitude ajuda o meio ambiente?",o:["Jogar lixo no chão","Reciclar","Desperdiçar água"],a:"Reciclar"},
{q:"Dinheiro nasce em árvore?",o:["Sim","Não, é fruto do trabalho","Só em fazenda"],a:"Não, é fruto do trabalho"},
{q:"Apagar a luz ajuda a:",o:["Gastar mais energia","Economizar energia","Queimar a lâmpada"],a:"Economizar energia"},
{q:"O que é consumo consciente?",o:["Comprar tudo que vê","Comprar só o necessário","Comprar por moda"],a:"Comprar só o necessário"},
{q:"Guardar dinheiro ajuda a realizar:",o:["Problemas","Sonhos","Confusão"],a:"Sonhos"},
{q:"O que significa cooperar?",o:["Ajudar e trabalhar junto","Trabalhar sozinho","Competir sempre"],a:"Ajudar e trabalhar junto"},
{q:"Qual material pode ser reciclado?",o:["Plástico","Terra","Comida"],a:"Plástico"},
{q:"Por que devemos economizar água?",o:["Porque acaba","Porque é importante para todos","Só para pagar menos"],a:"Porque é importante para todos"},
{q:"Ter um cofrinho serve para:",o:["Enfeite","Guardar dinheiro","Brincar"],a:"Guardar dinheiro"},
{q:"Plantar árvores ajuda o planeta porque:",o:["Suja o chão","Melhora o ar e o solo","Dá trabalho"],a:"Melhora o ar e o solo"},
{q:"Dinheiro bem cuidado:",o:["Some","Cresce com o tempo","Estraga"],a:"Cresce com o tempo"},
{q:"Separar o lixo é importante para:",o:["Atrapalhar","Facilitar a reciclagem","Dar mais lixo"],a:"Facilitar a reciclagem"},
{q:"Qual atitude ajuda o futuro?",o:["Desperdiçar","Planejar e cuidar","Ignorar"],a:"Planejar e cuidar"},
{q:"O Sicoob é:",o:["Um banco comum","Mais que uma escolha financeira","Um mercado"],a:"Mais que uma escolha financeira"},
{q:"O mascote Milhão ensina a:",o:["Gastar sem pensar","Cuidar do dinheiro e do planeta","Jogar lixo fora"],a:"Cuidar do dinheiro e do planeta"},
{q:"Um dos princípios do cooperativismo:",o:["Pensar só em si","Interesse pela comunidade","Obter vantagens agora"],a:"Interesse pela comunidade"}
];

// ============================
// (ADULTAS CONTINUAM ABAIXO)
// ============================

const questionsAdult = [
{q:"Educação financeira significa:",o:["Ganhar mais e gastar tudo","Planejar, economizar e investir com consciência","Evitar dinheiro"],a:"Planejar, economizar e investir com consciência"},
{q:"Consumo consciente é:",o:["Comprar por impulso","Pensar no impacto ambiental e financeiro","Comprar sempre o mais barato"],a:"Pensar no impacto ambiental e financeiro"},
{q:"Cooperar é:",o:["Crescer sozinho","Crescer junto e fortalecer a comunidade","Depender dos outros"],a:"Crescer junto e fortalecer a comunidade"},
{q:"O que diferencia o Sicoob?",o:["Taxas mais altas","Os clientes são donos do negócio","Não usa tecnologia"],a:"Os clientes são donos do negócio"},
{q:"Qual dessas soluções o Sicoob oferece ao produtor rural?",o:["Apenas conta corrente","Crédito, seguros e investimento","Somente cartões"],a:"Crédito, seguros e investimento"},
{q:"Cooperativismo significa:",o:["Crescer sozinho","Crescer juntos","Depender do governo"],a:"Crescer juntos"},
{q:"Qual o papel da tecnologia no agronegócio?",o:["Nenhum","Atrapalha a produção","Aumenta produtividade e sustentabilidade"],a:"Aumenta produtividade e sustentabilidade"},
{q:"Ao cooperar com o Sicoob, o resultado é:",o:["Desenvolvimento da comunidade","Lucro só para a instituição","Menos oportunidades"],a:"Desenvolvimento da comunidade"},
{q:"Educação financeira é:",o:["Ganhar muito dinheiro","Usar o dinheiro com planejamento e consciência","Gastar sem pensar"],a:"Usar o dinheiro com planejamento e consciência"},
{q:"Qual hábito reduz impactos ambientais?",o:["Consumo consciente","Desperdício","Uso excessivo de descartáveis"],a:"Consumo consciente"},
{q:"Investir com responsabilidade significa:",o:["Pensar só no retorno financeiro","Evitar investimentos","Considerar impactos sociais e ambientais (ESG)"],a:"Considerar impactos sociais e ambientais (ESG)"},
{q:"Pequenas atitudes ambientais geram impacto real?",o:["Não fazem diferença","Sim, quando feitas por todos","Só em grandes cidades"],a:"Sim, quando feitas por todos"},
{q:"Cooperativas contribuem para:",o:["Desenvolvimento sustentável local","Apenas lucro","Crescimento individual"],a:"Desenvolvimento sustentável local"},
{q:"Qual atitude ajuda mais a saúde financeira?",o:["Anotar ganhos e gastos","Usar limite sempre","Pagar mínimo da fatura"],a:"Anotar ganhos e gastos"},
{q:"Reserva de emergência é:",o:["Dinheiro para viagens","Valor guardado para imprevistos","Deixar parado na conta"],a:"Valor guardado para imprevistos"},
{q:"Qual atitude reduz desperdício financeiro?",o:["Não planejar","Controlar gastos mensais","Comprar por emoção"],a:"Controlar gastos mensais"},
{q:"Sustentabilidade envolve:",o:["Apenas meio ambiente","Economia, sociedade e meio ambiente","Apenas reciclagem"],a:"Economia, sociedade e meio ambiente"},
{q:"Pequenas atitudes ambientais:",o:["Não fazem diferença","Somadas geram grande impacto","São irrelevantes"],a:"Somadas geram grande impacto"},
{q:"Se as dívidas aumentam:",o:["Novo empréstimo","Renegociar e reorganizar orçamento","Ignorar cobranças"],a:"Renegociar e reorganizar orçamento"},
{q:"Planejamento financeiro ajuda a:",o:["Endividar","Realizar objetivos","Gastar mais"],a:"Realizar objetivos"},
{q:"Separar resíduos contribui para:",o:["Mais lixo","Reciclagem e reaproveitamento","Poluição"],a:"Reciclagem e reaproveitamento"},
{q:"Investimentos responsáveis consideram:",o:["Só retorno","Apenas risco","Impactos sociais e ambientais (ESG)"],a:"Impactos sociais e ambientais (ESG)"},
{q:"Economizar energia reduz:",o:["Custos e impactos ambientais","Conforto","Tecnologia"],a:"Custos e impactos ambientais"},
{q:"Crédito consciente deve ser usado para:",o:["Compras impulsivas","Planejamento e crescimento sustentável","Gastos desnecessários"],a:"Planejamento e crescimento sustentável"},
{q:"Cooperativas fortalecem:",o:["Grandes cidades","Economia local e comunidade","Apenas empresas"],a:"Economia local e comunidade"},
{q:"Qual hábito ajuda o meio ambiente e o bolso?",o:["Desperdício","Reutilização e economia","Consumo excessivo"],a:"Reutilização e economia"},
{q:"Educação financeira começa quando?",o:["Só adulta","Na escola","Desde cedo e continua sempre"],a:"Desde cedo e continua sempre"},
{q:"O papel do Sicoob é:",o:["Emprestar dinheiro","Oferecer soluções financeiras com cooperação","Cobrar taxas"],a:"Oferecer soluções financeiras com cooperação"},
{q:"Planejar gastos ajuda a evitar:",o:["Organização","Endividamento desnecessário","Economia"],a:"Endividamento desnecessário"},
{q:"Cuidar do dinheiro e do planeta é:",o:["Opção","Responsabilidade de todos","Só do governo"],a:"Responsabilidade de todos"}
];