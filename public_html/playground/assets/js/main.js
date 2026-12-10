


initTheme();
initLabSearch();
drawToolVisuals();
document.addEventListener("lab-theme-change", drawToolVisuals);

const page = document.body.dataset.page;
if (page === "distribution") initDistribution();
if (page === "clt") initCltSimulation();
if (page === "lln") initLlnSimulation();
if (page === "blue") initBlueSimulation();
if (page === "regression-basics" || page === "regression-case") initRegressionBasics();
if (page === "galton") initGaltonBoard();
if (page === "finite-sampling") initFiniteSampling();
if (page === "bayes") initBayesSimulation();
if (page === "random-numbers") initRandomNumbers();
if (page === "german-tank") initGermanTank();
if (page === "binomial-poisson") initBinomialPoisson();
if (page === "birthday") initBirthdayParadox();
if (page === "election-disclosure") initElectionDisclosure();
if (page === "monty") initMontyHall();
if (page === "airplane-seat") initAirplaneSeat();
if (page === "ci") initConfidenceIntervals();
if (page === "ht") initHypothesisTests();
if (page === "lookup") initLookupCalculator();
if (page === "tables") initReferenceTables();
initWorkbook();
initTableEnlarge();
