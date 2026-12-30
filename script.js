//====================================================
// IKON ONLINE TEST SYSTEM
// script.js
// PART 1A : CONFIGURATION + GLOBAL VARIABLES
//====================================================
//====================================================
// GOOGLE APPS SCRIPT URL
//====================================================
const SCRIPT_URL =
"https://script.google.com/macros/s/AKfycbxvJs4QgvlSBAbcg5zuRyS8TeAzAt-en0h5Kb0V_FUtR6r3HVk-XOxchf0EnKiqEhbr6w/exec";
//====================================================
// STUDENT DETAILS
//====================================================
let studentName = "";
let regNo = "";
let paperName = "";
let theoryPapers = [];
let practicalPapers = [];
let examMode = "";
let studentId = "";
let verificationCode = "";
let courseName = "";
let totalMarks = "";
let passingMarks = "";
//====================================================
// RESULT PAGE NAVIGATION CONTROL
//====================================================
let resultNavigationToken = 0;
let pdfAdminAccess = false;
//====================================================
// QUESTION DATA
//====================================================

let questions = [];
let answers = [];
let currentQuestion = 0;
//====================================================
// PRACTICAL TIMER
//====================================================

let practicalDuration = 30;

let practicalTotalTime = practicalDuration * 60;

let practicalTimer = null;

//====================================================
// EXAM STATE
//====================================================

let examStarted = false;
let examSubmitted = false;

let submitReason = "Manual Submit";

//====================================================
// SECURITY
//====================================================

let focusWarnings = 0;

const MAX_FOCUS_WARNING = 3;

let focusLock = false;

//====================================================
// RESULT ACCESS MODE
//====================================================

let isAdminMode = false;
let adminToken = "";
//====================================================
// TIMER
//====================================================

let totalTime = 30 * 60;

let timer = null;
let examDuration = 30;

//====================================================
// RESUME TEST SYSTEM
//====================================================

const RESUME_STORAGE_PREFIX = "IKON_RESUME_TEST_";

function getResumeKey() {

    if (!regNo || !paperName) {
        return "";
    }

    return (
        RESUME_STORAGE_PREFIX +
        String(regNo).trim().toUpperCase() +
        "_" +
        String(paperName).trim()
    );
}

//====================================================
// PERSIST SECURITY WARNINGS FOR THIS STUDENT/PAPER
// Refresh/network recovery must NOT reset cheating count.
//====================================================
function getFocusWarningKey() {
    const resumeKey = getResumeKey();
    return resumeKey ? "IKON_FOCUS_WARNINGS_" + resumeKey : "";
}

function loadFocusWarnings() {
    try {
        const key = getFocusWarningKey();
        if (!key) return 0;
        const value = Number(localStorage.getItem(key) || 0);
        return Number.isFinite(value) ? Math.max(0, Math.min(MAX_FOCUS_WARNING, value)) : 0;
    } catch (err) {
        console.log("Focus warning restore error:", err);
        return 0;
    }
}

function saveFocusWarnings() {
    try {
        const key = getFocusWarningKey();
        if (key) localStorage.setItem(key, String(focusWarnings));
    } catch (err) {
        console.log("Focus warning save error:", err);
    }
}

function clearFocusWarnings() {
    try {
        const key = getFocusWarningKey();
        if (key) localStorage.removeItem(key);
    } catch (err) {
        console.log("Focus warning clear error:", err);
    }
}
//====================================================
// SAVE RESUME DATA
//====================================================

function saveResumeState() {
    try {

        if (
            !regNo ||
            !paperName ||
            !questions ||
            questions.length === 0 ||
            examSubmitted
        ) {
            return;
        }

        const key = getResumeKey();

        if (!key) {
            return;
        }
        const resumeData = {

            regNo: regNo,

            paperName: paperName,

            studentName: studentName,

            questions: questions,

            answers: answers,

            currentQuestion: currentQuestion,

            endTime:
                window.ikonExamEndTime || 0,

            savedAt:
                Date.now()

        };

        localStorage.setItem(
            key,
            JSON.stringify(resumeData)
        );

    }
    catch(error) {

        console.log(
            "Resume Save Error:",
            error
        );

    }
}
//====================================================
// GET RESUME DATA
//====================================================

function getResumeState() {

    try {

        const key = getResumeKey();

        if (!key) {
            return null;
        }
        const saved =
            localStorage.getItem(key);

        if (!saved) {
            return null;
        }

        const data =
            JSON.parse(saved);

        if (
            !data ||
            !Array.isArray(data.questions) ||
            !Array.isArray(data.answers)
        ) {
            localStorage.removeItem(key);
            return null;
        }

        if (
            data.endTime &&
            Date.now() >= data.endTime
        ) {
            localStorage.removeItem(key);
            return null;
        }

        return data;
    }
    catch(error) {

        console.log(
            "Resume Load Error:",
            error
        );

        return null;

    }
}
//====================================================
// CLEAR RESUME DATA
//====================================================

function clearResumeState() {

    try {

        const key = getResumeKey();

        if (key) {

            localStorage.removeItem(
                key
            );
        }

        clearFocusWarnings();
    }
    catch(error) {

        console.log(
            "Resume Clear Error:",
            error
        );

    }

}
//====================================================
// WAITING PAGE STATUS CHECKER
//====================================================

let statusChecker = null;



//====================================================
// PAGE INITIALIZATION
//====================================================

window.addEventListener("DOMContentLoaded", initializeSystem);

function initializeSystem() {

    console.log("IKON ONLINE TEST SYSTEM");

    loadExamSettings();
    loadDuration();
    loadTestDate();
    loadTestTime();
    showTimer();
    checkQRVerification();
    loadPracticalTime();

}

//====================================================
// LOAD PRACTICAL TIME
//====================================================

function loadPracticalTime(){

    fetch(
        SCRIPT_URL + "?action=practicalTime"
    )

    .then(res => res.text())

    .then(function(data){

        practicalDuration = parseInt(data);

        if(
            isNaN(practicalDuration) ||
            practicalDuration <= 0
        ){

            practicalDuration = 15;

        }

        practicalTotalTime =
            practicalDuration * 60;

        console.log(
            "Practical Duration :",
            practicalDuration
        );

    })

    .catch(function(){

        practicalDuration = 15;

        practicalTotalTime =
            practicalDuration * 60;

    });

}

//====================================================
// LOAD EXAM SETTINGS
//====================================================

function loadExamSettings() {

    //--------------------------
    // STATUS
    //--------------------------

    fetch(SCRIPT_URL + "?action=status")

        .then(res => res.text())

        .then(status => {

            console.log("Exam Status :", status);

        })

        .catch(err => console.log(err));



    //--------------------------
    // DURATION
    //--------------------------

    //--------------------------
// DURATION
//--------------------------

fetch(SCRIPT_URL + "?action=duration")

.then(res => res.text())

.then(duration => {

    examDuration = parseInt(duration);

    if (!isNaN(examDuration) && examDuration > 0) {

        totalTime = examDuration * 60;

        showTimer();

        console.log("Exam Duration :", examDuration);

    } else {

        console.log("Invalid Duration :", duration);

    }

})

.catch(err => console.log(err));



    //--------------------------
    // TOTAL QUESTIONS
    //--------------------------

    fetch(SCRIPT_URL + "?action=totalQuestions")

        .then(res => res.text())

        .then(total => {

            console.log("Questions :", total);

        })

        .catch(err => console.log(err));

}



//====================================================
// LOAD TEST DURATION
//====================================================

function loadDuration() {

    fetch(SCRIPT_URL + "?action=duration")

    .then(res => res.text())

    .then(data => {

        examDuration = parseInt(data);

        if (isNaN(examDuration) || examDuration <= 0) {
            examDuration = 30;
        }

        totalTime = examDuration * 60;

        showTimer();

    })

    .catch(() => {

        examDuration = 30;
        totalTime = examDuration * 60;

        showTimer();

    });

}


//====================================================
// LOAD TEST TIME
//====================================================

//====================================================
// LOAD TEST TIME
//====================================================

function loadTestTime() {

    fetch(SCRIPT_URL + "?action=testTime")

        .then(function(res) {

            return res.text();

        })

        .then(function(data) {

            data = data.trim();

            const box =
                document.getElementById("testTime");

            if (!box) return;

            if (data !== "") {

                box.innerHTML =
                    "🕒 Test Time : " + data;

            }
            else {

                box.innerHTML =
                    "🕒 Test Time : --";

            }

        })

        .catch(function(err) {

            console.log("Test Time Error :", err);

            const box =
                document.getElementById("testTime");

            if (box) {

                box.innerHTML =
                    "🕒 Test Time : --";

            }

        });

}



//====================================================
// LOAD TEST DATE
//====================================================

function loadTestDate() {

    fetch(SCRIPT_URL + "?action=testDate")

        .then(function(res) {

            return res.text();

        })

        .then(function(data) {

            data = data.trim();

            const box =
                document.getElementById("testDate");

            if (!box) return;

            if (data !== "") {

                box.innerHTML =
                    "📅 Exam Date : " + data;

            }
            else {

                box.innerHTML =
                    "📅 Exam Date : --";

            }

        })

        .catch(function(err) {

            console.log("Test Date Error :", err);

            const box =
                document.getElementById("testDate");

            if (box) {

                box.innerHTML =
                    "📅 Exam Date : --";

            }

        });

}

//====================================================
// TIMER DISPLAY
//====================================================

function showTimer() {

    const minute = Math.floor(totalTime / 60);

    const second = totalTime % 60;

    const text =
        String(minute).padStart(2, "0") +
        ":" +
        String(second).padStart(2, "0");

    const timerBox = document.getElementById("timer");

    if (timerBox) {

        timerBox.innerHTML = text;

    }

}



//====================================================
// LOAD STUDENT PHOTO
//====================================================

function loadStudentPhoto(regNo) {

    const img = document.getElementById("studentPhoto");

    if (!img) {
        console.log("studentPhoto element not found");
        return;
    }

    console.log("Reg No =", regNo);
    console.log("Image Path =", regNo + ".jpeg");

    img.src = regNo + ".jpeg";

    img.onload = function () {
        console.log("Image Loaded");
    };

    img.onerror = function () {
        console.log("Image Not Found");
        this.src = "no-photo.jpeg";
    };

}
//====================================================
// RANDOMIZE QUESTIONS
//====================================================
function shuffleQuestions(array) {

    for (let i = array.length - 1; i > 0; i--) {

        const j = Math.floor(Math.random() * (i + 1));

        [array[i], array[j]] = [array[j], array[i]];

    }

}


//====================================================
// END OF PART 1A
//====================================================
//====================================================
// PART 1B-1
// LOGIN SYSTEM
//====================================================

//====================================================
// STUDENT LOGIN
// REG NO + NAME ONLY
//====================================================

//====================================================
// STUDENT LOGIN
// REG NO + NAME ONLY
//====================================================
async function startTest(){

    //================================================
    // GET INPUTS
    //================================================

    const nameInput =
        document.getElementById(
            "studentName"
        );

    const regInput =
        document.getElementById(
            "regNo"
        );


    if(
        !nameInput ||
        !regInput
    ){

        alert(
            "Login fields not found."
        );

        return;

    }


    //================================================
    // READ VALUES
    //================================================

    studentName =
        nameInput.value
        .trim();

    regNo =
        regInput.value
        .trim();


    //================================================
    // VALIDATION
    //================================================

    if(
        studentName === "" ||
        regNo === ""
    ){

        alert(
            "Please enter Registration Number and Student Name."
        );

        return;

    }


    //================================================
    // LOGIN BUTTON
    //================================================

    const loginBtn =
        document.getElementById(
            "loginBtn"
        );


    if(loginBtn){

        loginBtn.disabled =
            true;

        loginBtn.innerHTML =
            "Verifying...";

    }


    //================================================
    // GET DEVICE FINGERPRINT
    //================================================

    let fingerprint = "";

    try{

        fingerprint =
            await getDeviceFingerprint();

        console.log(
            "Device Fingerprint:",
            fingerprint
        );

    }
    catch(error){

        console.error(
            "Fingerprint Error:",
            error
        );


        if(loginBtn){

            loginBtn.disabled =
                false;

            loginBtn.innerHTML =
                "LOGIN";

        }


        alert(
            "Unable to verify this device. Please try again."
        );

        return;

    }


    //================================================
    // CHECK FINGERPRINT
    //================================================

    if(
        !fingerprint ||
        fingerprint.length < 20
    ){

        if(loginBtn){

            loginBtn.disabled =
                false;

            loginBtn.innerHTML =
                "LOGIN";

        }


        alert(
            "Device verification failed."
        );

        return;

    }


    //================================================
    // LOGIN API
    // REG NO + NAME + FINGERPRINT
    //================================================

    const loginURL =
        SCRIPT_URL +
        "?action=login" +
        "&regNo=" +
        encodeURIComponent(
            regNo
        ) +
        "&name=" +
        encodeURIComponent(
            studentName
        ) +
        "&fingerprint=" +
        encodeURIComponent(
            fingerprint
        );


    console.log(
        "Login URL:",
        loginURL
    );


    //================================================
    // FETCH LOGIN
    //================================================

    fetch(loginURL)

    .then(function(res){

        if(!res.ok){

            throw new Error(
                "Server Error: " +
                res.status
            );

        }

        return res.json();

    })

    .then(function(data){

        console.log(
            "Login Response:",
            data
        );


        //================================================
        // DEVICE NOT VERIFIED
        //================================================

        if(
            data.status ===
            "DEVICE_NOT_VERIFIED"
        ){

            if(loginBtn){

                loginBtn.disabled =
                    false;

                loginBtn.innerHTML =
                    "LOGIN";

            }


            alert(
                "This device is not approved for Student Login.\n\nPlease contact IKON Admin to approve this device."
            );

            return;

        }


        //================================================
        // DEVICE BLOCKED
        //================================================

        if(
            data.status ===
            "DEVICE_BLOCKED"
        ){

            if(loginBtn){

                loginBtn.disabled =
                    false;

                loginBtn.innerHTML =
                    "LOGIN";

            }


            alert(
                "This device has been blocked by IKON Admin.\n\nStudent Login is not allowed."
            );

            return;

        }


        //================================================
        // DEVICE ERROR
        //================================================

        if(
            data.status ===
            "DEVICE_ERROR"
        ){

            if(loginBtn){

                loginBtn.disabled =
                    false;

                loginBtn.innerHTML =
                    "LOGIN";

            }


            alert(
                data.message ||
                "Device verification error. Please contact IKON Admin."
            );

            return;

        }


        //================================================
        // RESET BUTTON
        //================================================

        if(loginBtn){

            loginBtn.disabled =
                false;

            loginBtn.innerHTML =
                "LOGIN";

        }


        //================================================
        // VALID LOGIN
        //================================================

        if(
            data.status ===
            "VALID"
        ){

            //============================================
            // SAVE STUDENT DATA
            //============================================

            studentName =
                data.name ||
                studentName;


            regNo =
                data.regNo ||
                regNo;


            courseName =
                data.course ||
                "";


            totalMarks =
                data.totalMarks ||
                "";


            passingMarks =
                data.passingMarks ||
                "";


            theoryPapers =
                Array.isArray(
                    data.theoryPapers
                )
                ?
                data.theoryPapers
                :
                [];


            practicalPapers =
                Array.isArray(
                    data.practicalPapers
                )
                ?
                data.practicalPapers
                :
                [];


            // Student ID server se mil raha hai,
            // lekin login par verify nahi ho raha.

            studentId =
                data.idNo ||
                "";


            //============================================
            // CHECK AVAILABLE EXAMS
            //============================================

            if(
                theoryPapers.length === 0 &&
                practicalPapers.length === 0
            ){

                alert(
                    "All assigned examinations have already been completed."
                );

                return;

            }


            //============================================
            // OPEN EXAM TYPE PAGE
            //============================================

            openExamTypePage();

            return;

        }


        //================================================
        // ALL PAPERS SUBMITTED
        //================================================

        if(
            data.status ===
            "ALL_SUBMITTED"
        ){

            alert(
                "All assigned examinations have already been completed."
            );

            return;

        }


        //================================================
        // INVALID LOGIN
        //================================================

        alert(
            data.message ||
            "Invalid Registration Number or Student Name."
        );

    })


    .catch(function(error){

        console.error(
            "Login Error:",
            error
        );


        if(loginBtn){

            loginBtn.disabled =
                false;

            loginBtn.innerHTML =
                "LOGIN";

        }


        alert(
            "Unable to connect with server."
        );

    });

}

//====================================================
// OPEN EXAM TYPE PAGE
//====================================================

//====================================================
// OPEN EXAM TYPE PAGE
//====================================================

function openExamTypePage(){

    const loginPage =
        document.getElementById("loginPage");

    const examTypePage =
        document.getElementById("examTypePage");

    const theoryPaperPage =
        document.getElementById("theoryPaperPage");

    const practicalPaperPage =
        document.getElementById("practicalPaperPage");

    const resultVerifyPage =
        document.getElementById("resultVerifyPage");

    const studentResultPage =
        document.getElementById("studentResultPage");

    const mockTestPage =
        document.getElementById("mockTestPage");

    //================================================
    // HIDE LOGIN PAGE
    // IMPORTANT: INLINE DISPLAY KO BHI REMOVE KARO
    //================================================

    if(loginPage){

        loginPage.classList.add("hidden");

        loginPage.style.setProperty(
            "display",
            "none",
            "important"
        );
    }


    //================================================
    // HIDE OTHER PAGES
    //================================================

    if(theoryPaperPage){

        theoryPaperPage.classList.add("hidden");

        theoryPaperPage.style.setProperty(
            "display",
            "none",
            "important"
        );
    }

    if(practicalPaperPage){

        practicalPaperPage.classList.add("hidden");

        practicalPaperPage.style.setProperty(
            "display",
            "none",
            "important"
        );
    }

    if(resultVerifyPage){

        resultVerifyPage.classList.add("hidden");

        resultVerifyPage.style.setProperty(
            "display",
            "none",
            "important"
        );
    }

    if(studentResultPage){

        studentResultPage.classList.add("hidden");

        studentResultPage.style.setProperty(
            "display",
            "none",
            "important"
        );
    }

    if(mockTestPage){

        mockTestPage.classList.add("hidden");

        mockTestPage.style.setProperty(
            "display",
            "none",
            "important"
        );
    }


    //================================================
    // SHOW EXAM TYPE PAGE
    //================================================

    if(examTypePage){

        examTypePage.classList.remove("hidden");

        examTypePage.style.removeProperty("display");
    }


    //================================================
    // STUDENT DETAILS
    //================================================

    const nameBox =
        document.getElementById("examTypeStudentName");

    const regBox =
        document.getElementById("examTypeRegNo");

    const courseBox =
        document.getElementById("examTypeCourse");

    if(nameBox)
        nameBox.textContent = studentName;

    if(regBox)
        regBox.textContent = regNo;

    if(courseBox)
        courseBox.textContent = courseName;


    //================================================
    // SCROLL TOP
    //================================================

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}
function continueTheoryExam(){

    const select =
        document.getElementById("theoryPaperSelect");

    if(!select || select.value === ""){

        alert("Please Select Theory Paper");

        return;
    }

    // Save selected paper
    paperName = select.value;

    // Exam mode
    examMode = "THEORY";

    // Hide paper selection page
    document
        .getElementById("theoryPaperPage")
        ?.classList.add("hidden");

    // Check student's individual exam time
    checkStudentExamTime();

}
//====================================================
// STUDENT INDIVIDUAL EXAM TIME CHECK
// Sheet1 P Column
//====================================================

let studentTimeChecker = null;

function checkStudentExamTime(){

    // Clear old checker
    if(studentTimeChecker !== null){

        clearInterval(studentTimeChecker);

        studentTimeChecker = null;

    }

    // First check immediately
    checkIndividualExamTime();

    // Check every 5 seconds
    studentTimeChecker = setInterval(
        checkIndividualExamTime,
        5000
    );

}


//====================================================
// CHECK INDIVIDUAL STUDENT EXAM TIME
// P = START TIME
// Q = END TIME
//====================================================

function checkIndividualExamTime(){

    if(
        !regNo ||
        !paperName
    ){
        return;
    }

    const url =
        SCRIPT_URL +
        "?action=questions" +
        "&paper=" +
        encodeURIComponent(paperName) +
        "&regNo=" +
        encodeURIComponent(regNo);

    fetch(url)

    .then(function(res){

        if(!res.ok){
            throw new Error(
                "Server Error: " + res.status
            );
        }

        return res.json();

    })

    .then(function(data){

        console.log(
            "Individual Exam Time Response:",
            data
        );
//------------------------------------------
// EXAM STATUS OFF
//------------------------------------------

if(
    data.status ===
    "EXAM_OFF"
){

    // Show waiting page
    document
        .getElementById("waitingPage")
        ?.classList.remove("hidden");

    // Hide test page
    document
        .getElementById("testPage")
        ?.classList.add("hidden");

    // Hide exam area
    document
        .getElementById("examArea")
        ?.classList.add("hidden");

    // Hide instruction page
    document
        .getElementById("instructionPage")
        ?.classList.add("hidden");

    // Keep checking status
    autoCheckStatus();

    return;
}
        //------------------------------------------
        // EXAM NOT STARTED
        //------------------------------------------

        if(
            data.status ===
            "EXAM_NOT_STARTED"
        ){

            document
                .getElementById("waitingPage")
                ?.classList.remove("hidden");

            document
                .getElementById("testPage")
                ?.classList.add("hidden");

            document
                .getElementById("examArea")
                ?.classList.add("hidden");

            //--------------------------------------
            // NO ALERT
            //--------------------------------------

            const waitingText =
                document.getElementById(
                    "motivationText"
                );

            if(waitingText){

                waitingText.innerHTML =
                    "Your examination will start at " +
                    "<b>" +
                    (data.examTime || "--") +
                    "</b>";

            }

            return;

        }


        //------------------------------------------
        // EXAM ENDED
        //------------------------------------------

        if(
            data.status ===
            "EXAM_ENDED"
        ){

            if(
                studentTimeChecker !== null
            ){

                clearInterval(
                    studentTimeChecker
                );

                studentTimeChecker = null;

            }

            stopTimer();

            showExamEndedScreen(
                data.endTime || ""
            );

            return;

        }


        //------------------------------------------
        // EXAM SUCCESS
        //------------------------------------------

        if(
            data.status ===
            "SUCCESS"
        ){

            //--------------------------------------
            // SAVE SERVER END TIME
            //--------------------------------------

            window.studentExamEndTime =
                data.endTime || "";

            //--------------------------------------
            // STOP START-TIME CHECKER
            //--------------------------------------

            if(
                studentTimeChecker !== null
            ){

                clearInterval(
                    studentTimeChecker
                );

                studentTimeChecker = null;

            }

            //--------------------------------------
            // OPEN NORMAL TEST
            //--------------------------------------

            openTest();

            return;

        }


        //------------------------------------------
        // OTHER ERROR
        //------------------------------------------

        if(
            data.status === "ERROR" ||
            data.status === "TIME_NOT_ASSIGNED" ||
            data.status === "INVALID_EXAM_TIME"
        ){

            console.log(
                "Exam Time Error:",
                data.message
            );

        }

    })

    .catch(function(error){

        console.log(
            "Individual Exam Time Check Error:",
            error
        );

    });

}
//====================================================
// PRACTICAL EXAM
//====================================================

//====================================================
// PRACTICAL EXAM
//====================================================

//====================================================
// OPEN PRACTICAL VERIFICATION
//====================================================

function continuePracticalExam(){

    const select =
        document.getElementById(
            "practicalPaperSelect"
        );


    if(
        !select ||
        select.value === ""
    ){

        alert(
            "Please Select Practical Paper"
        );

        return;

    }


    //================================================
    // SAVE PAPER
    //================================================

    paperName =
        select.value;


    examMode =
        "PRACTICAL";


    //================================================
    // HIDE PRACTICAL PAPER PAGE
    //================================================

    document
        .getElementById(
            "practicalPaperPage"
        )
        ?.classList.add(
            "hidden"
        );


    //================================================
    // HIDE PRACTICAL PAGE
    //================================================

    document
        .getElementById(
            "practicalPage"
        )
        ?.classList.add(
            "hidden"
        );


    //================================================
    // SHOW VERIFICATION PAGE
    //================================================

    document
        .getElementById(
            "practicalVerificationPage"
        )
        ?.classList.remove(
            "hidden"
        );


    //================================================
    // CLEAR OLD VALUES
    //================================================

    const idBox =
        document.getElementById(
            "practicalStudentIdInput"
        );


    const codeBox =
        document.getElementById(
            "practicalVerificationCodeInput"
        );


    if(idBox){

        idBox.value = "";

    }


    if(codeBox){

        codeBox.value = "";

    }


    //================================================
    // FOCUS ID
    //================================================

    setTimeout(
        function(){

            if(idBox){

                idBox.focus();

            }

        },
        100
    );

}
//====================================================
// PRACTICAL INSTRUCTION CHECKBOX
//====================================================

function togglePracticalStart(){

    const check =
        document.getElementById(
            "practicalInstructionCheck"
        );

    const startBtn =
        document.getElementById(
            "startPracticalBtn"
        );

    if(!check || !startBtn){

        return;

    }

    startBtn.disabled =
        !check.checked;

}
//====================================================
// START PRACTICAL EXAM
//====================================================

function startPracticalExam(){

    const check =
        document.getElementById(
            "practicalInstructionCheck"
        );

    if(!check || !check.checked){

        alert(
            "Please read and accept the Practical Examination Instructions."
        );

        return;

    }


    //---------------------------------------
    // Hide Instructions
    //---------------------------------------

    document
        .getElementById("practicalInstructionPage")
        ?.classList.add("hidden");


    //---------------------------------------
    // Show Questions
    //---------------------------------------

    document
        .getElementById("practicalQuestionArea")
        ?.classList.remove("hidden");


    //---------------------------------------
    // Load Questions
    //---------------------------------------

    loadPracticalQuestions();

}
    //====================================================
// SHOW PRACTICAL TIMER
//====================================================

function showPracticalTimer(){

    const minute =
        Math.floor(practicalTotalTime / 60);

    const second =
        practicalTotalTime % 60;

    const timerBox =
        document.getElementById("practicalTimer");

    if(!timerBox){
        return;
    }

    timerBox.innerHTML =

        String(minute).padStart(2,"0")

        + ":"

        + String(second).padStart(2,"0");

}
    //====================================================
// START PRACTICAL TIMER
//====================================================

function startPracticalTimer(){

    // Stop old timer if running
    if(practicalTimer){

        clearInterval(practicalTimer);

    }

    practicalTimer = setInterval(function(){

        practicalTotalTime--;

        showPracticalTimer();

        // Last 5 Minutes

        const timerBox =
            document.getElementById("practicalTimer");

        if(timerBox){

            if(practicalTotalTime <= 300){

                timerBox.style.color = "#d32f2f";

            }

        }

        // Time Over

        if(practicalTotalTime <= 0){

            clearInterval(practicalTimer);

            practicalTimer = null;

            alert(
                "Practical Exam Time Over.\nYour practical will be submitted automatically."
            );

            submitPractical();

        }

    },1000);

}
function stopPracticalTimer(){

    if(practicalTimer){

        clearInterval(practicalTimer);

        practicalTimer = null;

    }

}
//====================================================
// LOAD PRACTICAL QUESTIONS
//====================================================

function loadPracticalQuestions(){

    const area =
        document.getElementById(
            "practicalQuestionArea"
        );

    area.innerHTML =
        "<h3>Loading Questions...</h3>";

    fetch(

        SCRIPT_URL +

        "?action=practicalQuestions" +

       "&paper=" +
encodeURIComponent(paperName)

    )

    .then(res=>res.json())

    .then(function(data){

        if(data.status!="SUCCESS"){

            area.innerHTML =
                "<h3>"+data.message+"</h3>";

            return;

        }

        let html="";

        data.questions.forEach(function(q,index){

           html +=

'<div class="prQuestionCard">' +

    '<div class="prQuestionNo">' +

        'Question ' + (index+1) +

    '</div>' +
'<div class="prTopic">' +

    '<b>Topic :</b> ' +

    q.topic +

'</div>' +

'<div class="prQuestionText">' +

    q.question +

'</div>' +

'<div class="prQuestionHindi">' +

    (q.hindiQuestion || '') +

'</div>' +

'<div class="prQuestionMarks">' +

    'Marks: ' + q.marks +

'</div>' +

'<div class="prUploadBox">' +

    '<label>' +

        'Upload Screenshot' +

    '</label>' +
        '<input ' +

            'type="file" ' +

            'class="prScreenshot" ' +

            'data-topic="' + q.topic + '" ' +
               'data-question="' + encodeURIComponent(q.question) + '" ' +
            'accept=".png,.jpg,.jpeg">' +

    '</div>' +

'</div>';
        });

        area.innerHTML = html;

        //------------------------------------
        // Timer Start
        //------------------------------------

        practicalTotalTime =
            practicalDuration * 60;

        showPracticalTimer();

        startPracticalTimer();

    })

    .catch(function(){

        area.innerHTML =
        "<h3>Unable to Load Questions</h3>";

    });

}

//====================================================
// PART 1B-2
// TEST STATUS + WAITING PAGE
//====================================================


//====================================================
// CHECK TEST STATUS
//====================================================



//====================================================
// AUTO STATUS CHECK
//====================================================

function autoCheckStatus() {

    if (statusChecker !== null)
        return;

    statusChecker = setInterval(function () {

        fetch(SCRIPT_URL + "?action=status")

        .then(function (res) {

            return res.text();

        })

        .then(function (status) {

            status = status.trim().toUpperCase();

            if (status === "ON") {

                clearInterval(statusChecker);

                statusChecker = null;

                openTest();

            }

        })

        .catch(function (err) {

            console.log(err);

        });

    }, 5000);

}



//====================================================
// STOP AUTO CHECK
//====================================================

function stopStatusChecker() {

    if (statusChecker !== null) {

        clearInterval(statusChecker);

        statusChecker = null;

    }

}





//====================================================
// SHOW RANDOM LINE
//====================================================

function showRandomLine() {

    const box =
        document.getElementById("motivationText");

    if (!box)
        return;

    const random =
        Math.floor(
            Math.random() *
            motivationLines.length
        );

    box.innerHTML =
        motivationLines[random];

}



//====================================================
// OPEN TEST
//====================================================

function openTest() {
        // Stop individual student time checker
    if(studentTimeChecker !== null){

        clearInterval(studentTimeChecker);

        studentTimeChecker = null;

    }

    // Stop waiting checker
    stopStatusChecker();

    // Reset flags
    examSubmitted = false;
    submitReason = "Manual Submit";
    focusWarnings = 0;
    focusLock = false;


    // Hide Login
    const loginPage = document.getElementById("loginPage");
    if(loginPage)
        loginPage.classList.add("hidden");


    // Hide Waiting
    const waitingPage = document.getElementById("waitingPage");
    if(waitingPage)
        waitingPage.classList.add("hidden");


    // Show Test Page
    const testPage = document.getElementById("testPage");
    if(testPage)
        testPage.classList.remove("hidden");


    // Student Details

    const showName = document.getElementById("showName");
    const showReg = document.getElementById("showReg");
    const showPaper = document.getElementById("showPaper");
    const showCourse = document.getElementById("showCourse");
    const showMarks = document.getElementById("showMarks");
    const showPassing = document.getElementById("showPassingMarks");


    if(showName)
        showName.innerHTML = studentName;


    if(showReg)
        showReg.innerHTML = regNo;


    if(showPaper)
        showPaper.innerHTML = paperName;


    if(showCourse)
        showCourse.innerHTML = courseName;


    if(showMarks)
        showMarks.innerHTML = totalMarks;


    if(showPassing)
        showPassing.innerHTML = passingMarks;



    // Load Photo safely

    if(typeof loadStudentPhoto === "function"){
        loadStudentPhoto(regNo);
    }



    // Hide Exam Area

    const examArea = document.getElementById("examArea");

    if(examArea)
        examArea.classList.add("hidden");



    // Show Instruction Page

    //=====================================
// Show Verification Page First
//=====================================

document
.getElementById("verificationPage")
?.classList.remove("hidden");

document
.getElementById("instructionPage")
?.classList.add("hidden");



    // Reset checkbox

    const rules =
        document.getElementById("acceptRules");

    if(rules)
        rules.checked = false;



    // Disable Start Button

    const startBtn =
        document.getElementById("startExamBtn");


    if(startBtn)
        startBtn.disabled = true;

}
//====================================================
// VERIFY STUDENT ID
//====================================================

//====================================================
// VERIFY THEORY STUDENT
// REG NO + NAME + STUDENT ID + VERIFICATION CODE
//====================================================

//====================================================
// THEORY STUDENT VERIFICATION
// REG NO + NAME + STUDENT ID + VERIFICATION CODE
//====================================================

function verifyStudentID(){

    //================================================
    // GET ELEMENTS
    //================================================

    const idBox =
        document.getElementById(
            "studentIdInput"
        );

    const codeBox =
        document.getElementById(
            "examVerificationCode"
        );

    const verifyPage =
        document.getElementById(
            "verificationPage"
        );

    const instructionPage =
        document.getElementById(
            "instructionPage"
        );

    const examArea =
        document.getElementById(
            "examArea"
        );

    const verifyBtn =
        verifyPage
        ? verifyPage.querySelector(
            ".primary"
        )
        : null;


    //================================================
    // ELEMENT CHECK
    //================================================

    if(
        !idBox ||
        !codeBox ||
        !verifyPage ||
        !instructionPage
    ){

        console.error(
            "Theory verification elements not found."
        );

        alert(
            "Verification page error. Please refresh the page."
        );

        return;

    }


    //================================================
    // GET VALUES
    //================================================

    const enteredId =
        idBox.value
            .trim()
            .toUpperCase();


    const enteredCode =
        codeBox.value
            .trim()
            .toUpperCase();


    //================================================
    // VALIDATION
    //================================================

    if(
        enteredId === "" ||
        enteredCode === ""
    ){

        alert(
            "Please enter Student ID and Verification Code."
        );

        if(
            enteredId === ""
        ){

            idBox.focus();

        }else{

            codeBox.focus();

        }

        return;

    }


    //================================================
    // DISABLE VERIFY BUTTON
    //================================================

    if(verifyBtn){

        verifyBtn.disabled =
            true;

        verifyBtn.innerHTML =
            "Verifying...";

    }


    //================================================
    // SERVER URL
    //================================================

    const verifyURL =
        SCRIPT_URL +

        "?action=verifyExamStudent" +

        "&regNo=" +
        encodeURIComponent(
            regNo
        ) +

        "&name=" +
        encodeURIComponent(
            studentName
        ) +

        "&studentId=" +
        encodeURIComponent(
            enteredId
        ) +

        "&verificationCode=" +
        encodeURIComponent(
            enteredCode
        );


    console.log(
        "THEORY VERIFICATION REQUEST"
    );


    //================================================
    // SERVER VERIFICATION
    //================================================

    fetch(
        verifyURL
    )

    .then(function(response){

        if(!response.ok){

            throw new Error(
                "Server Error: " +
                response.status
            );

        }

        return response.json();

    })

    .then(function(data){

        console.log(
            "THEORY VERIFICATION RESPONSE:",
            data
        );


        //================================================
        // VALID
        //================================================

        if(
            data.status ===
            "VALID"
        ){

            //============================================
            // SAVE VERIFIED DETAILS
            //============================================

            studentId =
                data.studentId ||
                enteredId;


            verificationCode =
                enteredCode;


            //============================================
            // HIDE VERIFICATION PAGE
            //============================================

            verifyPage.classList.add(
                "hidden"
            );


            //============================================
            // KEEP QUESTION AREA HIDDEN
            //============================================

            if(examArea){

                examArea.classList.add(
                    "hidden"
                );

            }


            //============================================
            // SHOW INSTRUCTION PAGE
            //============================================

            instructionPage.classList.remove(
                "hidden"
            );


            //============================================
            // RESET INSTRUCTION CHECKBOX
            //============================================

            const acceptRules =
                document.getElementById(
                    "acceptRules"
                );


            if(acceptRules){

                acceptRules.checked =
                    false;

            }


            //============================================
            // DISABLE START EXAM BUTTON
            //============================================

            const startExamBtn =
                document.getElementById(
                    "startExamBtn"
                );


            if(startExamBtn){

                startExamBtn.disabled =
                    true;

            }


            //============================================
            // RESET QUESTION POSITION
            //============================================

            if(
                typeof currentQuestionIndex !==
                "undefined"
            ){

                currentQuestionIndex =
                    0;

            }


            //============================================
            // SUCCESS MESSAGE IN CONSOLE
            //============================================

            console.log(
                "Theory student verification successful."
            );


            return;

        }


        //================================================
        // INVALID
        //================================================

        alert(
            "Invalid Student ID or Verification Code."
        );


        // Clear both fields
        idBox.value =
            "";

        codeBox.value =
            "";


        // Focus Student ID
        idBox.focus();

    })

    .catch(function(error){

        console.error(
            "Theory Verification Error:",
            error
        );


        alert(
            "Unable to verify student details. Please try again."
        );

    })

    .finally(function(){

        //==============================================
        // RESTORE BUTTON
        //==============================================

        if(verifyBtn){

            verifyBtn.disabled =
                false;

            verifyBtn.innerHTML =
                "Verify";

        }

    });

}
//====================================================
// ENABLE START BUTTON
//====================================================

function enableStartExam() {

    const check =
        document.getElementById("acceptRules");

    const btn =
        document.getElementById("startExamBtn");

    if (!check || !btn)
        return;

    btn.disabled = !check.checked;

}
//====================================================
// PART 1B-2
// TEST STATUS + WAITING PAGE
//====================================================


//====================================================
// CHECK TEST STATUS
//====================================================

function checkTestStatus() {

    fetch(SCRIPT_URL + "?action=status")

    .then(function(res){
        return res.text();
    })

    .then(function(status){

        status = status.trim().toUpperCase();

        console.log("STATUS =", status);


        if(status === "ON"){

            openTest();

        }
        else{

            document
            .getElementById("loginPage")
            ?.classList.add("hidden");


            document
            .getElementById("waitingPage")
            ?.classList.remove("hidden");


            autoCheckStatus();

        }

    })

    .catch(function(error){

        console.log(error);

    });

}


//====================================================
// STOP AUTO CHECK
//====================================================

function stopStatusChecker() {

    if (statusChecker !== null) {

        clearInterval(statusChecker);

        statusChecker = null;

    }

}



//====================================================
// MOTIVATION LINES
//====================================================

const motivationLines = [

    "Believe in yourself.",

    "Stay calm and focused.",

    "Every question is an opportunity.",

    "Hard work always pays.",

    "Success begins with confidence.",

    "Stay positive and give your best.",

    "Read every question carefully.",

    "Confidence is your biggest strength.",

    "You can do it!",

    "Never lose your focus.",
 "Success is the sum of small efforts repeated day after day.",

"Believe in yourself. You are capable of amazing things.",

"Every exam is a step toward your dreams.",

"Hard work always beats talent when talent doesn't work hard.",

"Keep learning. Keep growing. Keep winning.",

"Your future is created by what you do today.",

"Small progress every day leads to big success.",

"Never stop learning because life never stops teaching."

];



//====================================================
// SHOW RANDOM LINE
//====================================================

function showRandomLine() {

    const box =
        document.getElementById("motivationText");

    if (!box)
        return;

    const random =
        Math.floor(
            Math.random() *
            motivationLines.length
        );

    box.innerHTML =
        motivationLines[random];

}



//====================================================
// OPEN TEST
//====================================================

//====================================================
// START EXAM
// WITH RESUME SUPPORT
//====================================================

function startExam() {

    //------------------------------------------
    // Prevent Double Click
    //------------------------------------------

    if (examStarted) {
        return;
    }


    //------------------------------------------
    // Check Existing Resume
    //------------------------------------------

    const savedResume =
        getResumeState();


    //------------------------------------------
    // Exam State
    //------------------------------------------

    examStarted = true;

    examSubmitted = false;

    // Keep the warning count when recovering an in-progress exam
    // after a browser refresh or temporary server/network failure.
    focusWarnings = savedResume ? loadFocusWarnings() : 0;
    if (!savedResume) clearFocusWarnings();

    focusLock = false;


    //------------------------------------------
    // Hide Instructions
    //------------------------------------------

    document
        .getElementById("instructionPage")
        ?.classList.add("hidden");


    //------------------------------------------
    // Show Exam Area
    //------------------------------------------

    document
        .getElementById("examArea")
        ?.classList.remove("hidden");


    //------------------------------------------
    // TIMER
    //------------------------------------------

    if (
        savedResume &&
        savedResume.endTime
    ) {

        window.ikonExamEndTime =
            savedResume.endTime;

        totalTime =
            Math.max(
                0,
                Math.ceil(
                    (
                        savedResume.endTime -
                        Date.now()
                    ) / 1000
                )
            );

    }
    else {

        totalTime =
            examDuration * 60;

        window.ikonExamEndTime =
            Date.now() +
            (totalTime * 1000);

    }


    //------------------------------------------
    // Show Timer
    //------------------------------------------

    showTimer();

    startTimer();


    //------------------------------------------
    // Load Questions
    //------------------------------------------

    loadPaperQuestions();


    //------------------------------------------
    // Fullscreen
    //------------------------------------------

    if (
        document.documentElement.requestFullscreen &&
        !document.fullscreenElement
    ) {

        document.documentElement
            .requestFullscreen()
            .catch(function () {});

    }

}

function loadPaperQuestions() {

    const url =
        SCRIPT_URL +
        "?action=questions" +
        "&paper=" +
        encodeURIComponent(paperName) +
        "&regNo=" +
        encodeURIComponent(regNo);

    console.log("Question URL:", url);

    fetch(url)

    .then(function (res) {

        if (!res.ok) {

            throw new Error("Server Error");

        }

        return res.json();

    })

    .then(function (data) {
               //--------------------------------------
// GLOBAL EXAM STATUS OFF
//--------------------------------------

if (data.status === "EXAM_OFF") {

    examStarted = false;

    // Hide exam
    document
        .getElementById("examArea")
        ?.classList.add("hidden");

    // Hide instruction
    document
        .getElementById("instructionPage")
        ?.classList.add("hidden");

    // Show waiting page
    document
        .getElementById("waitingPage")
        ?.classList.remove("hidden");

    // Start status checker
    autoCheckStatus();

    return;
}
        //--------------------------------------
        // EXAM TIME CHECK
        //--------------------------------------

        if (data.status === "EXAM_NOT_STARTED") {

            alert(
                data.message ||
                "Your exam has not started yet."
            );

            examStarted = false;

            document
                .getElementById("examArea")
                ?.classList.add("hidden");

            document
                .getElementById("instructionPage")
                ?.classList.remove("hidden");

            return;
        }


        //--------------------------------------
        // OTHER ERROR
        //--------------------------------------

        if (
            data.status === "ERROR" ||
            data.status === "TIME_NOT_ASSIGNED" ||
            data.status === "INVALID_EXAM_TIME"
        ) {

            alert(
                data.message ||
                "Unable to start examination."
            );

            examStarted = false;

            return;
        }


        //--------------------------------------
        // SUCCESS
        //--------------------------------------

        let questionData = data;

        // New Apps Script response
        if (
            data.status === "SUCCESS" &&
            Array.isArray(data.questions)
        ) {

            questionData =
                data.questions;

        }


        //--------------------------------------
        // VALIDATE QUESTIONS
        //--------------------------------------

        if (
            !Array.isArray(questionData) ||
            questionData.length === 0
        ) {

            alert(
                "No questions found for this paper."
            );

            return;

        }


     //--------------------------------------
// STORE / RESTORE QUESTIONS
//--------------------------------------

const savedResume =
    getResumeState();


if (
    savedResume &&
    Array.isArray(savedResume.questions) &&
    savedResume.questions.length ===
        questionData.length
) {

    //------------------------------------------
    // RESTORE OLD QUESTION ORDER
    //------------------------------------------

    questions =
        savedResume.questions;


    //------------------------------------------
    // RESTORE ANSWERS
    //------------------------------------------

    answers =
        new Array(
            questions.length
        ).fill("");


    for (
        let i = 0;
        i < questions.length;
        i++
    ) {

        if (
            savedResume.answers &&
            savedResume.answers[i] !== undefined
        ) {

            answers[i] =
                savedResume.answers[i];

        }

    }


    //------------------------------------------
    // RESTORE CURRENT QUESTION
    //------------------------------------------

    currentQuestion =
        Number(
            savedResume.currentQuestion || 0
        );


    //------------------------------------------
    // SAFETY
    //------------------------------------------

    if (
        currentQuestion < 0 ||
        currentQuestion >= questions.length
    ) {

        currentQuestion = 0;

    }


    console.log(
        "RESUME TEST RESTORED",
        currentQuestion + 1
    );

}
else {

    //------------------------------------------
    // NEW TEST
    //------------------------------------------

    questions =
        questionData;


    //------------------------------------------
    // EXISTING SHUFFLE
    //------------------------------------------

    shuffleQuestions(
        questions
    );


    //------------------------------------------
    // RESET ANSWERS
    //------------------------------------------

    answers =
        new Array(
            questions.length
        ).fill("");


    //------------------------------------------
    // FIRST QUESTION
    //------------------------------------------

    currentQuestion = 0;


    //------------------------------------------
    // SAVE NEW TEST
    //------------------------------------------

    saveResumeState();

}

        //--------------------------------------
        // PROGRESS
        //--------------------------------------

        updateProgress();


        //--------------------------------------
        // LOAD QUESTION
        //--------------------------------------

        loadQuestion();

    })

    .catch(function (err) {

        console.log(err);

        examStarted = false;

        alert(
            "Unable to load questions.\nPlease contact Administrator."
        );

    });

}



//====================================================
// LOAD QUESTION
//====================================================

function loadQuestion() {

    //------------------------------------------
    // Safety
    //------------------------------------------

    if (
        !questions ||
        questions.length === 0
    ) {
        return;
    }

    //------------------------------------------
    // Current Question
    //------------------------------------------

    const q =
        questions[currentQuestion];

    if (!q) return;

    //------------------------------------------
    // Question Number
    //------------------------------------------

    const number =
        document.getElementById(
            "questionNumber"
        );

    if (number) {

        number.innerHTML =
            "Question " +
            (currentQuestion + 1) +
            " of " +
            questions.length;

    }

    //------------------------------------------
    // Question Text
    //------------------------------------------

    const text =
        document.getElementById(
            "questionText"
        );

    if (text) {

        text.innerHTML = q.question;

    }
const hindiText =
    document.getElementById(
        "questionHindi"
    );

if (hindiText) {

    hindiText.innerHTML = q.hindiQuestion || "";

}
    //------------------------------------------
    // Options
    //------------------------------------------

    const optionBox =
        document.getElementById(
            "options"
        );

    if (!optionBox)
        return;

    optionBox.innerHTML = "";

    //------------------------------------------
    // Create Options
    //------------------------------------------

    q.options.forEach(function (
        option,
        index
    ) {

        const label =
            document.createElement("label");

        label.className = "option";

        const input =
            document.createElement("input");

        input.type = "radio";

        input.name = "answer";

        input.checked =
            answers[currentQuestion] === option;

        input.onclick = function () {

            saveAnswer(index);

        };
        const letters = ["A","B","C","D"];
        
        const letter = document.createElement("span");
        letter.className = "option-letter";
        letter.innerHTML = letters[index] + ".";
        
        const text = document.createElement("span");
        text.className = "option-text";
        text.innerHTML = option;
        
        label.appendChild(input);
        label.appendChild(letter);
        label.appendChild(text);
        optionBox.appendChild(label);
    });

    //------------------------------------------
    // Navigation Button
    //------------------------------------------

    const prev =
        document.getElementById(
            "prevBtn"
        );

    const next =
        document.getElementById(
            "nextBtn"
        );

    if (prev) {

        prev.disabled =
            currentQuestion === 0;

    }

    if (next) {

        next.disabled =
            currentQuestion ===
            questions.length - 1;

    }

    //------------------------------------------
    // Refresh UI
    //------------------------------------------

    updateProgress();

    createQuestionPalette();
        saveResumeState();
}
//====================================================
// PART 2B
// ANSWER SYSTEM + QUESTION NAVIGATION
//====================================================


//====================================================
// SAVE ANSWER
// WITH RESUME SAVE
//====================================================

function saveAnswer(optionIndex) {

    if (
        !questions.length ||
        !questions[currentQuestion]
    ) {
        return;
    }


    answers[currentQuestion] =
        questions[currentQuestion]
            .options[optionIndex];


    //------------------------------------------
    // SAVE RESUME
    //------------------------------------------

    saveResumeState();


    //------------------------------------------
    // Refresh Palette
    //------------------------------------------

    createQuestionPalette();

}


//====================================================
// CREATE QUESTION PALETTE
//====================================================

function createQuestionPalette() {

    const container =
        document.getElementById("questionNumbers");

    if (!container) return;

    container.innerHTML = "";

    questions.forEach(function (question, index) {

        const button =
            document.createElement("button");

        button.type = "button";

        button.innerHTML = index + 1;

        button.className = "q-btn";

        //------------------------------------
        // Current Question
        //------------------------------------

        if (index === currentQuestion) {

            button.classList.add("active");

        }

        //------------------------------------
        // Answered Question
        //------------------------------------

        if (
            answers[index] !== "" &&
            answers[index] !== undefined
        ) {

            button.classList.add("done");

        }

        //------------------------------------
        // Jump Question
        //------------------------------------

        button.addEventListener("click", function () {

            gotoQuestion(index);

        });

        container.appendChild(button);

    });

}



//====================================================
// NEXT QUESTION
//====================================================

function nextQuestion() {

    if (
        currentQuestion >=
        questions.length - 1
    ) {

        return;

    }

    currentQuestion++;

    loadQuestion();

}



//====================================================
// PREVIOUS QUESTION
//====================================================

function previousQuestion() {

    if (currentQuestion <= 0) {

        return;

    }

    currentQuestion--;

    loadQuestion();

}



//====================================================
// GOTO QUESTION
//====================================================

function gotoQuestion(index) {

    if (

        index < 0 ||

        index >= questions.length

    ) {

        return;

    }

    currentQuestion = index;

    loadQuestion();

}



//====================================================
// UPDATE PROGRESS
//====================================================

function updateProgress() {

    if (!questions.length)
        return;

    const progressBar =
        document.getElementById("progressBar");

    const progressText =
        document.getElementById("progressText");

    const percent =

        ((currentQuestion + 1) /

        questions.length) * 100;

    if (progressBar) {

        progressBar.style.width =
            percent + "%";

    }

    if (progressText) {

        progressText.innerHTML =

            "Question " +

            (currentQuestion + 1) +

            " / " +

            questions.length;

    }

}



//====================================================
// ANSWER SUMMARY
//====================================================

function getAnsweredCount() {

    return answers.filter(function (answer) {

        return answer !== "";

    }).length;

}



//====================================================
// UNANSWERED COUNT
//====================================================

function getUnansweredCount() {

    return questions.length -

           getAnsweredCount();

}
//====================================================
// PART 3A-1
// TIMER SYSTEM
//====================================================


//====================================================
// START TIMER
//====================================================

function startTimer() {

    //------------------------------------------
    // Prevent Duplicate Timer
    //------------------------------------------

    stopTimer();

    showTimer();

    timer = setInterval(function () {

        totalTime--;

        showTimer();
        saveResumeState();
        //----------------------------------
        // Last 5 Minutes
        //----------------------------------

        const timerBox =
            document.getElementById("timer");

        if (timerBox) {

            if (totalTime <= 300) {

                timerBox.classList.add("timer-danger");

            } else {

                timerBox.classList.remove("timer-danger");

            }

        }

        //----------------------------------
        // Time Over
        //----------------------------------

        if (totalTime <= 0) {

            stopTimer();

            submitReason = "Time Over";

            alert(
                "Time is over.\nYour test will be submitted automatically."
            );

            submitTest(true);

        }

    }, 1000);

}



//====================================================
// STOP TIMER
//====================================================

function stopTimer() {

    if (timer) {

        clearInterval(timer);

        timer = null;

    }

}

//====================================================
// THEORY SUBMIT - HIGH LOAD SAFE VERSION
//====================================================

let submitInProgress = false;


//====================================================
// SUBMIT TEST
//====================================================

async function submitTest(autoSubmit = false) {

    if (typeof clearFocusAwayCheck === "function") {
        clearFocusAwayCheck();
    }

    //================================================
    // HARD DUPLICATE PROTECTION
    //================================================

    if (
        examSubmitted ||
        submitInProgress
    ) {

        console.log(
            "Submit already in progress."
        );

        return;

    }


    //================================================
    // MANUAL CONFIRMATION
    //================================================

    if (!autoSubmit) {

        const ok =
            confirm(
                "Are you sure you want to submit the test?"
            );

        if (!ok) {

            return;

        }

    }


    //================================================
    // LOCK CLIENT
    //================================================

    submitInProgress = true;

    examSubmitted = true;

    focusLock = true;

    examStarted = false;


    //================================================
    // STOP TIMERS
    //================================================

    stopTimer();

    stopStatusChecker();


    if (
        typeof studentTimeChecker !==
        "undefined" &&
        studentTimeChecker !== null
    ) {

        clearInterval(
            studentTimeChecker
        );

        studentTimeChecker = null;

    }


    //================================================
    // DISABLE BUTTON
    //================================================

    const submitBtn =
        document.getElementById(
            "submitBtn"
        );


    if (submitBtn) {

        submitBtn.disabled = true;

        submitBtn.innerHTML =
            "Submitting...";

        submitBtn.style.pointerEvents =
            "none";

    }


    //================================================
    // PREPARE DATA
    //================================================

    const unattemptedCount =
        answers.filter(
            function(answer) {

                return answer === "";

            }
        ).length;


    const payload = {

        name:
            studentName,

        regNo:
            regNo,

        paperName:
            paperName,

        submitReason:
            submitReason,

        answers:
            answers,

        questions:
            questions,

        unattempted:
            unattemptedCount,

        passingMarks:
            passingMarks

    };


    console.log(
        "IKON SUBMIT:",
        payload
    );


    //================================================
    // SINGLE REQUEST
    //================================================

    try {

        const response =
            await fetch(
                SCRIPT_URL,
                {

                    method:
                        "POST",

                    headers: {

                        "Content-Type":
                            "text/plain;charset=utf-8"

                    },

                    body:
                        JSON.stringify(
                            payload
                        ),

                    cache:
                        "no-store"

                }
            );


        const result =
            (
                await response.text()
            ).trim();


        console.log(
            "Submit response:",
            result
        );


        //================================================
        // SUCCESS
        //================================================

        if (
            result ===
            "SUCCESS"
        ) {

            showSuccess();

            return;

        }


        //================================================
        // SERVER ALREADY SAVED
        //================================================

        if (
            result ===
            "ALREADY_SUBMITTED"
        ) {

            showSuccess();

            return;

        }


        //================================================
        // RATE LIMIT
        //================================================

        if (

            result
                .toLowerCase()
                .includes("rate limit") ||

            result
                .toLowerCase()
                .includes("too many") ||

            result
                .toLowerCase()
                .includes("quota") ||

            response.status === 429

        ) {

            console.error(
                "SERVER BUSY:",
                result
            );


            if (submitBtn) {

                submitBtn.innerHTML =
                    "Submission Pending...";

            }


            alert(
                "Server is busy right now.\n\n" +
                "Your exam submission is being protected from duplicate submission. " +
                "Please wait a moment."
            );


            return;

        }


        //================================================
        // OTHER ERROR
        //================================================

        console.error(
            "Submit error:",
            result
        );


        if (submitBtn) {

            submitBtn.innerHTML =
                "Submission Pending...";

        }


        alert(
            "Submission could not be confirmed.\n\n" +
            "Please do not submit again."
        );

    }


    catch (error) {

        console.error(
            "Submit network error:",
            error
        );


        // IMPORTANT:
        // Do not automatically send another POST.
        // The first request may already have reached
        // Apps Script and saved the result.

        if (submitBtn) {

            submitBtn.innerHTML =
                "Submission Pending...";

        }


        alert(
            "Network/server response could not be confirmed.\n\n" +
            "Please do not click Submit again."
        );

    }

}
//====================================================
// PART 3B
// SUCCESS PAGE + RESET + LOGOUT
//====================================================


//====================================================
// SHOW SUCCESS PAGE
//====================================================

function showSuccess() {

    //------------------------------------------
    // Stop Everything
    //------------------------------------------

    stopTimer();
    stopStatusChecker();
        
    //------------------------------------------
    // REMOVE SAVED RESUME
    //------------------------------------------

    clearResumeState();
    //------------------------------------------
    // Reset Exam Flags
    //------------------------------------------

    examStarted = false;
    examSubmitted = true;
    focusLock = true;

    //------------------------------------------
    // Hide All Pages
    //------------------------------------------
    document
    .getElementById("practicalPage")
    ?.classList.add("hidden");
    document.getElementById("loginPage")
        ?.classList.add("hidden");

    document.getElementById("waitingPage")
        ?.classList.add("hidden");

    document.getElementById("testPage")
        ?.classList.add("hidden");

    //------------------------------------------
    // Hide Exam Sections
    //------------------------------------------

    document.getElementById("instructionPage")
        ?.classList.add("hidden");

    document.getElementById("examArea")
        ?.classList.add("hidden");

    //------------------------------------------
    // Show Success Page
    //------------------------------------------

    document.getElementById("successPage")
        ?.classList.remove("hidden");

    //------------------------------------------
    // Show Student Name
    //------------------------------------------

    document.getElementById("thankStudent").innerHTML =
        "Thank You, <b>" + studentName + "</b>";

    //------------------------------------------
    // Random Motivational Line
    //------------------------------------------

    let random = Math.floor(Math.random() * motivationLines.length);

    document.getElementById("motivationLine").innerText =
        motivationLines[random];

}

//====================================================
// RESET COMPLETE EXAM
//====================================================

function resetExam() {

    //------------------------------------------
    // Stop Timers
    //------------------------------------------

    stopTimer();
    stopStatusChecker();

    //------------------------------------------
    // Student
    //------------------------------------------

    studentName = "";
    regNo = "";
    paperName = "";
    studentId = "";
verificationCode = "";
  theoryPapers = [];
practicalPapers = [];

    //------------------------------------------
    // Questions
    //------------------------------------------

    questions = [];
    answers = [];
    currentQuestion = 0;

    //------------------------------------------
    // Exam State
    //------------------------------------------

    examStarted = false;
    examSubmitted = false;

    submitReason = "Manual Submit";

    //------------------------------------------
    // Security
    //------------------------------------------

    focusWarnings = 0;
    focusLock = false;

    //------------------------------------------
    // Timer
    //------------------------------------------

    totalTime = 30 * 60;

    showTimer();

    //------------------------------------------
    // Clear Photo
    //------------------------------------------

    const img =
        document.getElementById("studentPhoto");

    if (img) {

        img.src = "no-photo.png";

    }

}



//====================================================
// BACK TO LOGIN PAGE
//====================================================

//====================================================
// BACK TO LOGIN PAGE
//====================================================

function goLogin() {

    //================================================
    // STOP TIMERS / CHECKERS
    //================================================

    if (typeof stopPracticalTimer === "function") {
        stopPracticalTimer();
    }

    if (typeof stopStatusChecker === "function") {
        stopStatusChecker();
    }

    if (typeof clearInterval === "function" && mockTimerInterval) {
        clearInterval(mockTimerInterval);
        mockTimerInterval = null;
    }


    //================================================
    // ALL PAGES TO HIDE
    //================================================

    const pagesToHide = [
        "examTypePage",
        "theoryPaperPage",
        "practicalPaperPage",
        "practicalPage",
        "verificationPage",
        "practicalVerificationPage",
        "instructionPage",
        "waitingPage",
        "testPage",
        "successPage",
        "leaderboardPage",
        "studentResultPage",
        "resultVerifyPage",
        "mockTestPage",
        "mockTestModal"
    ];


    //================================================
    // HIDE ALL PAGES
    //================================================

    pagesToHide.forEach(function(id) {

        const page =
            document.getElementById(id);

        if (!page) return;

        page.classList.add("hidden");

        page.style.setProperty(
            "display",
            "none",
            "important"
        );

    });


    //================================================
    // SHOW LOGIN PAGE
    //================================================

    const loginPage =
        document.getElementById("loginPage");

    if (loginPage) {

        loginPage.classList.remove("hidden");

        loginPage.style.setProperty(
            "display",
            "block",
            "important"
        );

    }


    //================================================
    // RESET EXAM
    //================================================

    if (typeof resetExam === "function") {
        resetExam();
    }


    //================================================
    // CLEAR LOGIN INPUTS
    //================================================

    const studentInput =
        document.getElementById("studentName");

    const regInput =
        document.getElementById("regNo");

    if (studentInput) {
        studentInput.value = "";
    }

    if (regInput) {
        regInput.value = "";
    }


    //================================================
    // HIDE PAPER SELECTION
    //================================================

    const label =
        document.getElementById("paperLabel");

    const select =
        document.getElementById("paperSelect");

    if (label) {
        label.style.display = "none";
    }

    if (select) {

        select.style.display = "none";
        select.innerHTML = "";

    }


    //================================================
    // CLOSE MOCK MODAL
    //================================================

    const mockModal =
        document.getElementById("mockTestModal");

    if (mockModal) {

        mockModal.classList.add("hidden");

        mockModal.style.setProperty(
            "display",
            "none",
            "important"
        );

    }


    //================================================
    // RESET MOCK TEST
    //================================================

    if (typeof mockQuestions !== "undefined") {
        mockQuestions = [];
    }

    if (typeof currentMockIdx !== "undefined") {
        currentMockIdx = 0;
    }

    if (typeof mockAnswerState !== "undefined") {
        mockAnswerState = {};
    }

    if (typeof currentMockSheet !== "undefined") {
        currentMockSheet = "";
    }

    if (typeof mockTimeLeft !== "undefined") {
        mockTimeLeft = 45 * 60;
    }


    //================================================
    // SCROLL TO TOP
    //================================================

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}
//------------------------------------------
// Reset Exam Type Page
//------------------------------------------


//====================================================
// EXIT EXAM
//====================================================

function logoutExam() {

    if (!confirm(
        "Do you want to exit the test?"
    )) {

        return;

    }

    goLogin();

}



//====================================================
// WINDOW LOAD SAFETY
//====================================================

window.addEventListener("load", function () {

    showTimer();

});



//====================================================
// END OF PART 3B
//====================================================
//====================================================
// PART 4A
// EXAM SECURITY
//====================================================


//====================================================
// CHECK EXAM RUNNING
//====================================================

function isExamRunning() {

    const examArea =
        document.getElementById("examArea");

    return (

        examStarted &&

        !examSubmitted &&

        examArea &&

        !examArea.classList.contains("hidden")

    );

}



//====================================================
// SECURITY SUBMIT
//====================================================

function securitySubmit(reason) {

    if (!isExamRunning()) return;

    if (examSubmitted) return;

    submitReason = reason;

    submitTest(true);

}



//====================================================
// GIVE WARNING
//====================================================

let lastFocusViolationAt = 0;

function giveFocusWarning(reason) {

    //----------------------------------
    // Security only during exam
    //----------------------------------

    if (!isExamRunning()) return;

    //----------------------------------
    // Already submitted
    //----------------------------------

    if (examSubmitted) return;

    //----------------------------------
    // Prevent duplicate events caused by one action. For example,
    // tab switch can fire visibilitychange + blur almost together.
    //----------------------------------

    const now = Date.now();
    if (focusLock || (now - lastFocusViolationAt) < 1800) return;

    lastFocusViolationAt = now;
    focusLock = true;

    focusWarnings++;
    saveFocusWarnings();

    //----------------------------------
    // Auto Submit
    //----------------------------------

    if (focusWarnings >= MAX_FOCUS_WARNING) {

        submitReason = reason;

        alert(

            "❌ Maximum warnings reached.\n\n" +

            "Your test has been submitted automatically."

        );

        securitySubmit(reason);

        return;

    }

    //----------------------------------
    // Warning Message
    //----------------------------------

    alert(

        "⚠ Warning " +

        focusWarnings +

        "/" +

        MAX_FOCUS_WARNING +

        "\n\n" +

        reason +

        "\n\nPlease continue the exam carefully."

    );

    //----------------------------------
    // Re-enter Fullscreen
    //----------------------------------

    if (

        !document.fullscreenElement &&

        document.documentElement.requestFullscreen

    ) {

        document.documentElement

            .requestFullscreen()

            .catch(function () {});

    }

    //----------------------------------
    // Unlock
    //----------------------------------

    setTimeout(function () {

        if (!examSubmitted) {

            focusLock = false;

        }

    }, 1000);

}



//====================================================
// RIGHT CLICK
//====================================================

document.addEventListener(

    "contextmenu",

    function (e) {

        if (isExamRunning()) {

            e.preventDefault();

        }

    }

);



//====================================================
// COPY
//====================================================

document.addEventListener(

    "copy",

    function (e) {

        if (isExamRunning()) {

            e.preventDefault();

        }

    }

);



//====================================================
// CUT
//====================================================

document.addEventListener(

    "cut",

    function (e) {

        if (isExamRunning()) {

            e.preventDefault();

        }

    }

);



//====================================================
// PASTE
//====================================================

document.addEventListener(

    "paste",

    function (e) {

        if (isExamRunning()) {

            e.preventDefault();

        }

    }

);



//====================================================
// DRAG
//====================================================

document.addEventListener(

    "dragstart",

    function (e) {

        if (isExamRunning()) {

            e.preventDefault();

        }

    }

);



//====================================================
// TEXT SELECT
//====================================================

document.addEventListener(

    "selectstart",

    function (e) {

        if (isExamRunning()) {

            e.preventDefault();

        }

    }

);



//====================================================
// KEYBOARD SECURITY
//====================================================

document.addEventListener(

    "keydown",

    function (e) {

        if (!isExamRunning()) return;

        const key =
            e.key.toLowerCase();

        //----------------------------------

        if (e.key === "F12") {

            e.preventDefault();

        }

        //----------------------------------

        if (e.ctrlKey && key === "u") {

            e.preventDefault();

        }

        //----------------------------------

        if (

            e.ctrlKey &&

            e.shiftKey &&

            (

                key === "i" ||

                key === "j" ||

                key === "c"

            )

        ) {

            e.preventDefault();

        }

        //----------------------------------

        if (

            e.ctrlKey &&

            (

                key === "s" ||

                key === "p"

            )

        ) {

            e.preventDefault();

        }

    }

);
//====================================================
// PART 4B
// SECURITY EVENTS
//====================================================


//====================================================
// TAB / WINDOW SWITCH - 5 SECOND GRACE PERIOD
// Return within 5 seconds: continue without warning.
// Away for more than 5 seconds: cancel by auto-submitting.
//====================================================

const FOCUS_RETURN_GRACE_MS = 5000;
let focusAwayTimer = null;
let focusAwayReason = "Tab or window switch detected.";
let focusAwayStartedAt = 0;

function startFocusAwayCheck(reason) {

    if (!isExamRunning() || examSubmitted) return;

    // visibilitychange + blur may fire for the same switch.
    // Keep the first timer; do not restart the 5-second period.
    if (focusAwayTimer !== null) return;

    focusAwayReason = reason || "Tab or window switch detected.";
    focusAwayStartedAt = Date.now();

    focusAwayTimer = setTimeout(function () {

        focusAwayTimer = null;

        if (!isExamRunning() || examSubmitted) return;

        // If the student has returned, the event handler clears this timer.
        // Recheck browser state as a final safeguard.
        if (!document.hidden && document.hasFocus()) return;

        focusWarnings = Math.min(MAX_FOCUS_WARNING, focusWarnings + 1);
        saveFocusWarnings();

        // Allow two 5-second violations. Cancel on the third warning.
        if (focusWarnings >= MAX_FOCUS_WARNING) {
            submitReason = "Exam cancelled: " + focusAwayReason + " Student did not return within 5 seconds.";

            alert(
                "❌ EXAM CANCELLED\n\n" +
                "You have used both chances. You again left the exam window for more than 5 seconds.\n" +
                "Your exam will now be submitted automatically."
            );

            securitySubmit(submitReason);
            return;
        }

        alert(
            "⚠ WARNING " + focusWarnings + "/2\n\n" +
            "You did not return to the exam within 5 seconds.\n" +
            "You have " + (2 - focusWarnings) + " chance(s) remaining.\n\n" +
            "If you leave the exam window again for more than 5 seconds after using both chances, your exam will be cancelled."
        );

    }, FOCUS_RETURN_GRACE_MS);
}

function clearFocusAwayCheck() {

    if (focusAwayTimer !== null) {
        clearTimeout(focusAwayTimer);
        focusAwayTimer = null;
    }

    focusAwayStartedAt = 0;
}

// Tab hidden / browser minimized / switched to another app.
document.addEventListener("visibilitychange", function () {

    if (!isExamRunning()) return;

    if (document.hidden) {
        startFocusAwayCheck("Tab changed or browser minimized.");
    } else {
        clearFocusAwayCheck();
    }

});

// Window loses focus (including switching to another application).
window.addEventListener("blur", function () {

    if (!isExamRunning()) return;

    startFocusAwayCheck("Exam window lost focus.");

});

// Student returned to the exam window within the grace period.
window.addEventListener("focus", function () {

    if (!isExamRunning()) return;

    if (!document.hidden) {
        clearFocusAwayCheck();
    }

});

//====================================================
// FULLSCREEN EXIT
//====================================================

document.addEventListener(
    "fullscreenchange",
    function () {

        if (!isExamRunning()) {
            return;
        }

        if (!document.fullscreenElement) {

            giveFocusWarning(
                "Fullscreen mode exited."
            );

        }

    }
);



//====================================================
// BEFORE REFRESH / CLOSE
//====================================================

window.addEventListener(
    "beforeunload",
    function (e) {

        if (!isExamRunning()) {
            return;
        }

        e.preventDefault();

        e.returnValue = "";

    }
);



//====================================================
// BLOCK BACK BUTTON
//====================================================

history.pushState(
    null,
    "",
    location.href
);

window.addEventListener(
    "popstate",
    function () {

        history.pushState(
            null,
            "",
            location.href
        );

        if (!isExamRunning()) {
            return;
        }

        giveFocusWarning(
            "Back button is not allowed."
        );

    }
);



// NOTE: pagehide is intentionally NOT treated as cheating.
// It fires during normal browser refresh/reload too. Resume data
// is saved by the separate beforeunload/pagehide handlers below.


//====================================================
// WINDOW RESIZE
//====================================================

window.addEventListener(
    "resize",
    function () {

        if (!isExamRunning()) {
            return;
        }

        if (!document.fullscreenElement) {

            giveFocusWarning(
                "Fullscreen mode exited."
            );

        }

    }
);



//====================================================
// END OF SECURITY
//====================================================
//====================================================
// RESULT MODULE
//====================================================

function openResultVerifyPage(event) {

    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    const pages = [
        "loginPage",
        "examTypePage",
        "theoryPage",
        "practicalPage",
        "examFormPage",
        "mockTestModal",
        "mockTestPage",
        "hallTicketVerifyPage"
    ];

    pages.forEach(function(id) {
        const el = document.getElementById(id);

        if (el) {
            el.classList.add("hidden");
            el.style.setProperty("display", "none", "important");
            el.style.visibility = "hidden";
            el.style.opacity = "0";
            el.style.pointerEvents = "none";
        }
    });

    const resultPage = document.getElementById("resultVerifyPage");

    if (!resultPage) {
        console.error("resultVerifyPage not found");
        return;
    }

    resultPage.classList.remove("hidden");

    resultPage.style.setProperty("display", "block", "important");
    resultPage.style.visibility = "visible";
    resultPage.style.opacity = "1";
    resultPage.style.pointerEvents = "auto";
    resultPage.style.position = "relative";
    resultPage.style.zIndex = "99999";

    window.scrollTo({
        top: 0,
        behavior: "instant"
    });
}

console.log(
    "Security System Loaded Successfully"
);

//====================================================
// VERIFY RESULT STUDENT
// FINAL CLICK FIX
//====================================================

window.verifyResultStudent = function (skipVerificationCode) {

    console.log(
        "VERIFY RESULT BUTTON CLICKED"
    );

    if (!skipVerificationCode) {
        const input =
            document.getElementById(
                "resultStudentID"
            );

        if (!input) {
            console.error("resultStudentID not found");
            alert("Verification field not found.");
            return;
        }

        const code = String(input.value || "").trim();

        if (code === "") {
            alert("Please Enter Verification Code");
            input.focus();
            return;
        }

        if (code !== "16112001") {
            alert("Invalid Verification Code");
            input.focus();
            return;
        }

        console.log("Verification Code Accepted");
    } else {
        console.log("Public result publication: verification code bypassed by publication setting.");
    }


    //===============================================
    // RESULT DATE SYSTEM
    //===============================================

    if (
        typeof resultNavigationToken !==
        "undefined"
    ) {

        resultNavigationToken++;

    }


    const dateBox =
        document.getElementById(
            "studentExamDateBox"
        );

    const dateSelect =
        document.getElementById(
            "studentExamDateSelect"
        );

    const dateMessage =
        document.getElementById(
            "studentExamDateMessage"
        );


    //===============================================
    // CLEAR OLD RESULT
    //===============================================

    if (
        typeof clearStudentResultTable ===
        "function"
    ) {

        clearStudentResultTable();

    }


    //===============================================
    // HIDE VERIFICATION PAGE
    //===============================================

    const verifyPage =
        document.getElementById(
            "resultVerifyPage"
        );

    if (verifyPage) {

        verifyPage.classList.add(
            "hidden"
        );

        verifyPage.style.setProperty(
            "display",
            "none",
            "important"
        );

        verifyPage.style.setProperty(
            "visibility",
            "hidden",
            "important"
        );

        verifyPage.style.setProperty(
            "pointer-events",
            "none",
            "important"
        );

    }


    //===============================================
    // SHOW STUDENT RESULT PAGE
    //===============================================

    const resultPage =
        document.getElementById(
            "studentResultPage"
        );

    if (!resultPage) {

        console.error(
            "studentResultPage not found"
        );

        alert(
            "Student Result Page not found."
        );

        return;
    }


    resultPage.classList.remove(
        "hidden"
    );

    resultPage.style.setProperty(
        "display",
        "block",
        "important"
    );

    resultPage.style.setProperty(
        "visibility",
        "visible",
        "important"
    );

    resultPage.style.setProperty(
        "opacity",
        "1",
        "important"
    );

    resultPage.style.setProperty(
        "pointer-events",
        "auto",
        "important"
    );

    resultPage.style.setProperty(
        "position",
        "relative",
        "important"
    );

    resultPage.style.setProperty(
        "z-index",
        "999999",
        "important"
    );


    //===============================================
    // DATE BOX
    //===============================================

    if (dateBox) {

        dateBox.style.setProperty(
            "display",
            "block",
            "important"
        );

    }


    //===============================================
    // RESET DATE DROPDOWN
    //===============================================

    if (dateSelect) {

        dateSelect.innerHTML = `
            <option value="">
                Loading Examination Dates...
            </option>
        `;

    }


    if (dateMessage) {

        dateMessage.textContent =
            "Loading examination dates...";

    }


    //===============================================
    // LOAD DATES
    //===============================================

    fetch(
        SCRIPT_URL +
        "?action=studentResultDates" +
        "&_=" +
        Date.now()
    )

    .then(function (response) {

        if (!response.ok) {

            throw new Error(
                "Server Error: " +
                response.status
            );

        }

        return response.json();

    })

    .then(function (data) {

        console.log(
            "Result Dates:",
            data
        );


        if (
            !data ||
            data.status !== "SUCCESS"
        ) {

            throw new Error(
                "Unable to load examination dates."
            );

        }


        if (!dateSelect) {

            return;

        }


        dateSelect.innerHTML = `
            <option value="">
                -- Select Examination Date --
            </option>
        `;


        if (
            !Array.isArray(data.dates) ||
            data.dates.length === 0
        ) {

            dateSelect.innerHTML = `
                <option value="">
                    No Result Date Available
                </option>
            `;

            if (dateMessage) {

                dateMessage.textContent =
                    "No published examination result is available.";

            }

            return;

        }


        data.dates.forEach(
            function (date) {

                const option =
                    document.createElement(
                        "option"
                    );

                option.value =
                    date;

                option.textContent =
                    typeof formatStudentResultDate ===
                    "function"
                    ? formatStudentResultDate(date)
                    : date;

                dateSelect.appendChild(
                    option
                );

            }
        );


        if (dateMessage) {

            dateMessage.textContent =
                "Please select an examination date to view results.";

        }

    })

    .catch(function (error) {

        console.error(
            "Result Date Error:",
            error
        );


        if (dateSelect) {

            dateSelect.innerHTML = `
                <option value="">
                    Unable to load dates
                </option>
            `;

        }


        if (dateMessage) {

            dateMessage.textContent =
                "Unable to load examination dates.";

        }

    });

};
//====================================================
// CLEAR STUDENT RESULT DATA
//====================================================

function clearStudentResultTable(){

    const body =
        document.getElementById(
            "resultTableBody"
        );


    if(body){

        body.innerHTML = "";

    }


    const search =
        document.getElementById(
            "searchResult"
        );


    if(search){

        search.value = "";

        search.style.display =
            "none";

    }


    const resultBox =
        document.querySelector(
            "#studentResultPage .result-list-box"
        );


    if(resultBox){

        const table =
            resultBox.querySelector(
                ".table-responsive"
            );

        if(table){

            table.style.display =
                "none";

        }


        const footer =
            resultBox.querySelector(
                ".result-footer"
            );

        if(footer){

            footer.style.display =
                "none";

        }

    }

}


//====================================================
// LOAD RESULTS FOR SELECTED DATE
//====================================================

let selectedStudentResultDate = "";


function loadStudentResultsByDate(
    selectedDate
){

    if(!selectedDate){

        selectedStudentResultDate = "";

        clearStudentResultTable();

        const message =
            document.getElementById(
                "studentExamDateMessage"
            );

        if(message){

            message.textContent =
                "Please select an examination date to view results.";

        }

        return;

    }


    selectedStudentResultDate =
        selectedDate;


    const body =
        document.getElementById(
            "resultTableBody"
        );


    const resultBox =
        document.querySelector(
            "#studentResultPage .result-list-box"
        );


    if(body){

        body.innerHTML = `
            <tr>
                <td
                    colspan="18"
                    style="
                        text-align:center;
                        padding:40px;
                        font-size:16px;
                        font-weight:600;
                    "
                >
                    Loading results...
                </td>
            </tr>
        `;

    }


    if(resultBox){

        const table =
            resultBox.querySelector(
                ".table-responsive"
            );

        if(table){

            table.style.display =
                "";

        }

    }


    const search =
        document.getElementById(
            "searchResult"
        );


    if(search){

        search.style.display =
            "";

    }


    const footer =
        document.querySelector(
            "#studentResultPage .result-footer"
        );


    if(footer){

        footer.style.display =
            "";

    }


    const message =
        document.getElementById(
            "studentExamDateMessage"
        );


    if(message){

        message.textContent =
            "Loading results for " +
            formatStudentResultDate(
                selectedDate
            ) +
            "...";

    }


    const myToken =
        ++resultNavigationToken;


    fetch(
        SCRIPT_URL +
        "?action=studentResultList" +
        "&examDate=" +
        encodeURIComponent(
            selectedDate
        ) +
        "&_=" +
        Date.now()
    )

    .then(function(res){

        if(!res.ok){

            throw new Error(
                "Server Error: " +
                res.status
            );

        }

        return res.json();

    })

    .then(function(data){

        if(
            myToken !==
            resultNavigationToken
        ){

            return;

        }


        if(
            !data ||
            data.status !== "SUCCESS"
        ){

            throw new Error(
                "Unable to load results."
            );

        }


        if(!body){

            return;

        }


        body.innerHTML = "";


        let visibleCount = 0;


        if(
            Array.isArray(data.results)
        ){

            data.results.forEach(
                function(r){

                    // Server already filters published
                    if(
                        r.publishStatus !== "YES"
                    ){

                        return;

                    }


                    visibleCount++;


                    const tr =
                        document.createElement(
                            "tr"
                        );


                    tr.innerHTML = `

                        <td>
                            ${visibleCount}
                        </td>

                        <td>
                            ${r.marksheetNo || ""}
                        </td>

                        <td>
                            ${r.regNo || ""}
                        </td>

                        <td>
                            ${r.studentName || ""}
                        </td>

                        <td>
                            ${r.course || ""}
                        </td>

                        <td>
                            ${r.paperName || ""}
                        </td>

                        <td>
                            ${r.theory || ""}
                        </td>

                        <td>
                            ${r.practical || ""}
                        </td>

                        <td>
                            ${r.viva || ""}
                        </td>

                        <td>
                            ${r.notes || ""}
                        </td>

                        <td>
                            ${r.behaviour || ""}
                        </td>

                        <td>
                            ${r.project || ""}
                        </td>

                        <td>
                            ${(r.totalMarks === null || r.totalMarks === undefined || String(r.totalMarks).trim() === "" || !Number.isFinite(Number(String(r.totalMarks).replace(/,/g, "").trim()))) ? (r.totalMarks || "") : Math.round(Number(String(r.totalMarks).replace(/,/g, "").trim()))}
                        </td>

                        <td>
                            ${r.percentage || ""}
                        </td>

                        <td>
                            ${r.grade || ""}
                        </td>

                        <td>
                            ${r.result || ""}
                        </td>

                        <td>
                            ${r.resultDate || ""}
                        </td>

                        <td>

                            <button
                                class="viewMarksheetBtn"
                                onclick="verifyMarksheet('${String(r.paperName || "").replace(/'/g,"\\'")}')"
                            >
                                View Marksheet
                            </button>

                        </td>

                    `;


                    body.appendChild(tr);

                }
            );

        }


        if(visibleCount === 0){

            body.innerHTML = `

                <tr>

                    <td
                        colspan="18"
                        style="
                            text-align:center;
                            padding:45px 20px;
                            font-size:16px;
                            font-weight:600;
                        "
                    >
                        No published result available
                        for this examination date.
                    </td>

                </tr>

            `;

        }


        if(message){

            message.textContent =
                visibleCount +
                " result" +
                (
                    visibleCount === 1
                    ? ""
                    : "s"
                ) +
                " found for " +
                formatStudentResultDate(
                    selectedDate
                ) +
                ".";

        }

    })

    .catch(function(error){

        console.error(
            "Student Result Error:",
            error
        );


        if(body){

            body.innerHTML = `

                <tr>

                    <td
                        colspan="18"
                        style="
                            text-align:center;
                            padding:40px;
                        "
                    >
                        Unable to load results.
                    </td>

                </tr>

            `;

        }

    });

}


//====================================================
// FORMAT RESULT DATE
//====================================================

function formatStudentResultDate(
    value
){

    if(!value){

        return "";

    }


    const parts =
        String(value)
            .split("-");


    if(parts.length === 3){

        return (
            parts[2] +
            "-" +
            parts[1] +
            "-" +
            parts[0]
        );

    }


    return value;

}
//====================================
// BACK LOGIN
//====================================

//====================================================
// BACK TO MAIN LOGIN PAGE
//====================================================

function backToLogin(){

    //================================================
    // CANCEL ANY RUNNING RESULT REQUEST
    //================================================

    resultNavigationToken++;


    //================================================
    // HIDE LEADERBOARD
    //================================================

    document
        .getElementById("leaderboardPage")
        ?.classList.add("hidden");


    //================================================
    // HIDE RESULT VERIFY PAGE
    //================================================

    document
        .getElementById("resultVerifyPage")
        ?.classList.add("hidden");


    //================================================
    // HIDE STUDENT RESULT LIST
    //================================================

    document
        .getElementById("studentResultPage")
        ?.classList.add("hidden");


    //================================================
    // HIDE ADMIN ANSWER DETAILS
    //================================================

    document
        .getElementById("adminAnswerDetailsPage")
        ?.classList.add("hidden");


    //================================================
    // HIDE MARKSHEET
    //================================================

    document
        .getElementById("marksheetPage")
        ?.classList.add("hidden");


    //================================================
    // HIDE ADMIN VERIFY PAGE
    //================================================

    document
        .getElementById("adminVerifyPage")
        ?.classList.add("hidden");


    //================================================
    // HIDE QR VERIFY PAGE
    //================================================

    document
        .getElementById("qrVerifyPage")
        ?.classList.add("hidden");


    //================================================
    // RESET ADMIN MODE
    //================================================

    isAdminMode = false;
    adminToken = "";

document
    .getElementById("deviceManagementAccess")
    ?.style
    .setProperty("display", "none");

document
    .getElementById("adminDevicePage")
    ?.classList
    .add("hidden");
    //================================================
    // CLEAR RESULT SEARCH
    //================================================

    const search =
        document.getElementById("searchResult");

    if(search){
        search.value = "";
    }


    //================================================
    // CLEAR RESULT VERIFICATION CODE
    //================================================

    const resultID =
        document.getElementById("resultStudentID");

    if(resultID){
        resultID.value = "";
    }


    //================================================
    // CLEAR ADMIN CODE
    //================================================

    const adminCode =
        document.getElementById("adminVerifyCode");

    if(adminCode){
        adminCode.value = "";
    }


    //================================================
    // CLEAR RESULT TABLE
    //================================================

    const resultBody =
        document.getElementById("resultTableBody");

    if(resultBody){
        resultBody.innerHTML = "";
    }


    //================================================
    // CLEAR ADMIN ANSWER DETAILS
    //================================================

    const answerContainer =
        document.getElementById(
            "adminAnswerDetailsContainer"
        );

    if(answerContainer){
        answerContainer.innerHTML = "";
    }


    //================================================
    // SHOW LOGIN PAGE
    //================================================

    document
        .getElementById("loginPage")
        ?.classList.remove("hidden");


    //================================================
    // SCROLL TOP
    //================================================

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}



        // Create Question Details

     
//====================================================
// BACK TO RESULT LIST FROM ANSWER DETAILS
//====================================================

function backToResultListFromAnswers(){
        hideStudentLoginForAdmin();

    // Hide Answer Details Page

    document
        .getElementById("adminAnswerDetailsPage")
        ?.classList.add("hidden");


    // Show Result List

    document
        .getElementById("studentResultPage")
        ?.classList.remove("hidden");

}
// =====================================================
// PROFESSIONAL ADMIN ANSWER DETAILS
// =====================================================

function openAdminAnswerDetails(regNo, paperName){

    if(!regNo || !paperName){
        alert("Student details missing.");
        return;
    }

    // Hide Result List
    document
        .getElementById("studentResultPage")
        ?.classList.add("hidden");

    // Show Answer Details
    document
        .getElementById("adminAnswerDetailsPage")
        ?.classList.remove("hidden");


    // Loading
    const container =
        document.getElementById(
            "adminAnswerDetailsContainer"
        );

    if(container){

        container.innerHTML = `
            <div class="answerLoading">

                <div class="loadingSpinner"></div>

                <p>
                    Loading Answer Details...
                </p>

            </div>
        `;
    }


    // Clear old data

    setText(
        "answerStudentName",
        "Loading..."
    );

    setText(
        "answerRegNo",
        regNo
    );

    setText(
        "answerPaperName",
        paperName
    );

    setText(
        "answerSubmitDate",
        "--"
    );


    // =================================================
    // FETCH ANSWER DETAILS
    // =================================================

    fetch(
        SCRIPT_URL +
        "?action=adminAnswerDetails" +
        "&regNo=" +
        encodeURIComponent(regNo) +
        "&paper=" +
        encodeURIComponent(paperName)
    )

    .then(function(res){

        return res.json();

    })

    .then(function(data){

        console.log(
            "ADMIN ANSWER DETAILS:",
            data
        );


        if(
            data.status !== "SUCCESS"
        ){

            showAnswerDetailsError(
                data.status ||
                "Unable to load answer details."
            );

            return;
        }


        renderAdminAnswerDetails(
            data
        );

    })

    .catch(function(error){

        console.log(
            "Answer Details Error:",
            error
        );

        showAnswerDetailsError(
            "Unable to connect with server."
        );

    });

}


// =====================================================
// SAFE TEXT
// =====================================================

function setText(id,value){

    const element =
        document.getElementById(id);

    if(element){

        element.textContent =
            value == null
            ? ""
            : String(value);

    }

}


// =====================================================
// HTML ESCAPE
// =====================================================

function escapeAnswerHTML(value){

    if(value === null ||
       value === undefined){

        return "";
    }

    return String(value)

        .replace(/&/g,"&amp;")

        .replace(/</g,"&lt;")

        .replace(/>/g,"&gt;")

        .replace(/"/g,"&quot;")

        .replace(/'/g,"&#039;");

}


// =====================================================
// RENDER ANSWER DETAILS
// =====================================================
//====================================================
// SET ANSWER PAGE TEXT
//====================================================

function setAnswerText(id, value){

    const element =
        document.getElementById(id);

    if(!element){
        console.warn(
            "Element not found:",
            id
        );
        return;
    }

    element.textContent =
        value === null ||
        value === undefined ||
        value === ""
            ? "--"
            : String(value);

}
//====================================================
// HIDE STUDENT LOGIN FOR ADMIN MODE
//====================================================

function hideStudentLoginForAdmin(){

    // Candidate Login
    document
        .getElementById("loginPage")
        ?.classList
        .add("hidden");

    // Result verification
    document
        .getElementById("resultVerifyPage")
        ?.classList
        .add("hidden");

    // Marksheet
    document
        .getElementById("marksheetPage")
        ?.classList
        .add("hidden");

    // Normal result page
    document
        .getElementById("resultPage")
        ?.classList
        .add("hidden");

    // Admin verification
    document
        .getElementById("adminVerifyPage")
        ?.classList
        .add("hidden");

}
function renderAdminAnswerDetails(data){

    // -------------------------------------------------
    // STUDENT DETAILS
    // -------------------------------------------------

    setText(
        "answerStudentName",
        data.name || "--"
    );

    setText(
        "answerRegNo",
        data.regNo || "--"
    );

    setText(
        "answerPaperName",
        data.paper || "--"
    );


    // -------------------------------------------------
    // DATE
    // -------------------------------------------------

    setText(
        "answerSubmitDate",
        data.date ||
        data.submitDate ||
        "--"
    );


    const details =
        Array.isArray(data.details)
        ? data.details
        : [];


    // -------------------------------------------------
    // COUNTS
    // -------------------------------------------------

    let total = details.length;

    let correct = 0;

    let wrong = 0;

    let unattempted = 0;


    details.forEach(function(item){

        const status =
            String(
                item.status || ""
            )
            .trim()
            .toUpperCase();


        if(status === "CORRECT"){

            correct++;

        }

        else if(status === "WRONG"){

            wrong++;

        }

        else{

            unattempted++;

        }

    });


    setText(
        "answerTotal",
        total
    );

    setText(
        "answerCorrect",
        correct
    );

    setText(
        "answerWrong",
        wrong
    );

    setText(
        "answerUnattempted",
        unattempted
    );


    // -------------------------------------------------
    // QUESTION CONTAINER
    // -------------------------------------------------

    const container =
        document.getElementById(
            "adminAnswerDetailsContainer"
        );


    if(!container){

        return;
    }


    if(details.length === 0){

        container.innerHTML = `

            <div class="answerEmpty">

                <div class="answerEmptyIcon">
                    📭
                </div>

                <h3>
                    No Answer Details Found
                </h3>

                <p>
                    Question-wise response data
                    is not available for this submission.
                </p>

            </div>

        `;

        return;
    }


    // -------------------------------------------------
    // BUILD QUESTIONS
    // -------------------------------------------------

    let html = "";


    details.forEach(function(item,index){

        const questionNo =
            item.qNo ||
            item.questionNo ||
            (index + 1);


        const question =
            item.question ||
            "Question not available";


        const studentAnswer =
            item.studentAnswer ||
            item.answer ||
            "";


        const correctAnswer =
            item.correctAnswer ||
            "";


        const status =
            String(
                item.status ||
                "UNATTEMPTED"
            )
            .trim()
            .toUpperCase();


        let statusClass =
            "statusUnattempted";

        let statusText =
            "UNATTEMPTED";


        if(status === "CORRECT"){

            statusClass =
                "statusCorrect";

            statusText =
                "✓ CORRECT";

        }

        else if(status === "WRONG"){

            statusClass =
                "statusWrong";

            statusText =
                "✕ WRONG";

        }


        const displayStudentAnswer =
            studentAnswer.trim() === ""
            ? "Not Attempted"
            : studentAnswer;


        html += `

            <div class="adminAnswerCard">


                <!-- QUESTION HEADER -->

                <div class="answerQuestionHeader">

                    <div class="questionNumber">

                        <div class="questionNumberBadge">
                            ${escapeAnswerHTML(questionNo)}
                        </div>

                        <span>
                            Question
                            ${escapeAnswerHTML(questionNo)}
                        </span>

                    </div>


                    <div class="
                        answerStatusBadge
                        ${statusClass}
                    ">

                        ${statusText}

                    </div>

                </div>


                <!-- QUESTION BODY -->

                <div class="answerQuestionBody">


                    <div class="answerQuestionText">

                        ${escapeAnswerHTML(question)}

                    </div>


                    <!-- ANSWER COMPARISON -->

                    <div class="answerCompareGrid">


                        <!-- STUDENT -->

                        <div class="
                            answerBox
                            studentAnswerBox
                        ">

                            <div class="answerBoxTitle">

                                Student Answer

                            </div>


                            <div class="answerValue">

                                ${escapeAnswerHTML(
                                    displayStudentAnswer
                                )}

                            </div>

                        </div>


                        <!-- CORRECT -->

                        <div class="
                            answerBox
                            correctAnswerBox
                        ">

                            <div class="answerBoxTitle">

                                Correct Answer

                            </div>


                            <div class="answerValue">

                                ${escapeAnswerHTML(
                                    correctAnswer ||
                                    "Not Available"
                                )}

                            </div>

                        </div>


                    </div>

                </div>

            </div>

        `;

    });


    container.innerHTML = html;

}
// =====================================================
// ANSWER DETAILS ERROR
// =====================================================

function showAnswerDetailsError(message){

    const container =
        document.getElementById(
            "adminAnswerDetailsContainer"
        );


    if(!container){

        return;
    }


    let text =
        "Unable to load answer details.";


    if(message === "RESULT_NOT_FOUND"){

        text =
            "Submitted result was not found.";

    }

    else if(
        message ===
        "OLD_DATA_NO_QUESTION_ORDER"
    ){

        text =
            "Question-wise details are not available for this old submission.";

    }


    container.innerHTML = `

        <div class="answerEmpty">

            <div class="answerEmptyIcon">
                ⚠️
            </div>

            <h3>
                Answer Details Unavailable
            </h3>

            <p>
                ${escapeAnswerHTML(text)}
            </p>

        </div>

    `;

}

//====================================================
// BACK TO RESULT LIST + REFRESH
//====================================================

function backToResultList(){

    resultNavigationToken++;


    // Hide Marksheet and clear inline display overrides from fillMarksheet().
    const marksheetPage = document.getElementById("marksheetPage");
    if(marksheetPage){
        marksheetPage.classList.add("hidden");
        marksheetPage.style.setProperty("display","none","important");
        marksheetPage.style.setProperty("visibility","hidden","important");
        marksheetPage.style.setProperty("pointer-events","none","important");
    }


    // Hide Leaderboard
    document
        .getElementById(
            "leaderboardPage"
        )
        ?.classList.add("hidden");


    // Show Result List and remove inline hiding applied when marksheet opened.
    const studentResultPage = document.getElementById("studentResultPage");
    if(studentResultPage){
        studentResultPage.classList.remove("hidden");
        studentResultPage.style.removeProperty("display");
        studentResultPage.style.removeProperty("visibility");
        studentResultPage.style.removeProperty("pointer-events");
    }


    // Keep selected date
    if(
        selectedStudentResultDate
    ){

        const select =
            document.getElementById(
                "studentExamDateSelect"
            );


        if(select){

            select.value =
                selectedStudentResultDate;

        }


        loadStudentResultsByDate(
            selectedStudentResultDate
        );

    }


    window.scrollTo({

        top:0,

        behavior:"smooth"

    });

}
//====================================================
// IKON LOGO SECRET ACCESS
// 3 taps = existing admin verification
// 5 taps = Assignment PDF Admin login
// Works whether this script loads before or after DOMContentLoaded.
//====================================================
(function(){
  var tapCount = 0;
  var tapResetTimer = null;
  var threeTapTimer = null;
  var bound = false;

  function bindIkonSecretLogo(){
    if(bound) return;
    var logo = document.getElementById('ikonLogo');
    if(!logo) return;
    bound = true;
    logo.addEventListener('click', function(){
      tapCount++;
      clearTimeout(tapResetTimer);

      if(tapCount === 4 && threeTapTimer){
        clearTimeout(threeTapTimer);
        threeTapTimer = null;
      }

      if(tapCount === 3){
        threeTapTimer = setTimeout(function(){
          if(tapCount === 3){
            tapCount = 0;
            threeTapTimer = null;
            if(typeof window.openAdminVerify === 'function') window.openAdminVerify();
            else if(typeof openAdminVerify === 'function') openAdminVerify();
          }
        }, 850);
      }

      if(tapCount >= 5){
        tapCount = 0;
        clearTimeout(tapResetTimer);
        if(threeTapTimer) clearTimeout(threeTapTimer);
        threeTapTimer = null;
        if(typeof window.openIkonAssignmentAdminLogin === 'function'){
          window.openIkonAssignmentAdminLogin();
        } else {
          alert('Assignment PDF module load nahi hua. Page refresh karke dobara try karein.');
        }
        return;
      }

      tapResetTimer = setTimeout(function(){
        tapCount = 0;
        if(threeTapTimer) clearTimeout(threeTapTimer);
        threeTapTimer = null;
      }, 2200);
    });
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', bindIkonSecretLogo, {once:true});
  } else {
    bindIkonSecretLogo();
  }
  // In case the logo is added after initial page render.
  setTimeout(bindIkonSecretLogo, 500);
})();


//====================================================
// OPEN ADMIN VERIFICATION
//====================================================

function openAdminVerify(){

    document
        .getElementById("adminVerifyPage")
        ?.classList.remove("hidden");


    const codeBox =
        document.getElementById("adminVerifyCode");

    if(codeBox){

        codeBox.value = "";

        setTimeout(function(){

            codeBox.focus();

        },100);

    }

}


//====================================================
// VERIFY ADMIN
//====================================================

//====================================================
// VERIFY ADMIN
//====================================================

//====================================================
// VERIFY ADMIN
//====================================================

//====================================================
// VERIFY ADMIN
//====================================================

function verifyAdmin(){

    const codeBox =
        document.getElementById(
            "adminVerifyCode"
        );


    if(!codeBox){

        alert(
            "Verification box not found."
        );

        return;

    }


    const code =
        codeBox.value.trim();


    if(code === ""){

        alert(
            "Please Enter Verification Code"
        );

        return;

    }


    //================================================
    // VERIFY WITH APPS SCRIPT
    //================================================

    fetch(
        SCRIPT_URL +
        "?action=verifyAdmin" +
        "&code=" +
        encodeURIComponent(code)
    )

    .then(function(res){

        return res.json();

    })

    .then(function(data){

        console.log(
            "ADMIN VERIFICATION:",
            data
        );


        //================================================
        // SUCCESS
        //================================================

        if(
            data.status === "SUCCESS"
        ){

            //============================================
            // ADMIN MODE ON
            //============================================

            isAdminMode = true;


            //============================================
            // SAVE ADMIN TOKEN
            //============================================

            adminToken =
                data.token || "";


            console.log(
                "ADMIN TOKEN SAVED:",
                adminToken
            );


            //============================================
            // HIDE STUDENT LOGIN
            //============================================

            hideStudentLoginForAdmin();


            //============================================
            // HIDE ADMIN VERIFICATION PAGE
            //============================================

            document
                .getElementById(
                    "adminVerifyPage"
                )
                ?.classList
                .add("hidden");
         if(pdfAdminAccess === true){

    pdfAdminAccess = false;

    // SHOW RESULT PAGE
    document
        .getElementById("studentResultPage")
        ?.classList.remove("hidden");

    // OPEN DATE-WISE PDF PANEL
    openDateWiseResultPDF();

    return;
}



            //============================================
            // SHOW ADMIN RESULT PAGE
            //============================================

            document
                .getElementById(
                    "studentResultPage"
                )
                ?.classList
                .remove("hidden");


            //============================================
            // LOAD THEORY RESULTS
            //============================================

            loadAdminResults();

//================================================
// SHOW APPROVED DEVICE MANAGEMENT BUTTON
// ADMIN ONLY
//================================================

document
    .getElementById("deviceManagementAccess")
    ?.style
    .setProperty(
        "display",
        "block"
    );


            return;

        }


        //================================================
        // INVALID CODE
        //================================================

        alert(
            "Invalid Admin Verification Code"
        );


        codeBox.value = "";

        codeBox.focus();

    })

    .catch(function(err){

        console.error(
            "Admin Verification Error:",
            err
        );


        alert(
            "Unable to verify Admin."
        );

    });

}
//====================================================
// HIDE STUDENT LOGIN WHEN ADMIN MODE IS ACTIVE
//====================================================

function hideStudentLoginForAdmin(){

    // Candidate Login / Main Login Page
    document
        .getElementById("loginPage")
        ?.classList
        .add("hidden");


    // Result verification page
    document
        .getElementById("resultVerifyPage")
        ?.classList
        .add("hidden");


    // Marksheet page
    document
        .getElementById("marksheetPage")
        ?.classList
        .add("hidden");


    // Normal student result page
    // Admin result page को बाद में loadAdminResults()
    // खुद show करेगा.
}
//====================================================
// ADMIN RESULT LIST
// ONLY AVAILABLE AFTER ADMIN VERIFICATION
//====================================================

//====================================================
// ADMIN THEORY RESULT LIST
//====================================================

function loadAdminResults(){
    hideStudentLoginForAdmin();

    //================================================
    // ADMIN SECURITY CHECK
    //================================================

    if(isAdminMode !== true){

        console.warn(
            "Unauthorized attempt to open Admin Results."
        );

        return;

    }


    if(!adminToken){

        console.warn(
            "Admin token missing."
        );

        return;

    }


    //================================================
    // RESULT TABLE BODY
    //================================================

    const body =
        document.getElementById(
            "resultTableBody"
        );


    if(!body){

        console.error(
            "resultTableBody not found."
        );

        return;

    }


    //================================================
    // LOADING
    //================================================

    body.innerHTML = `

        <tr>

            <td
                colspan="9"
                style="
                    text-align:center;
                    padding:45px;
                    font-size:18px;
                    font-weight:700;
                    color:#1e3a8a;
                "
            >

                Loading Theory Results...

            </td>

        </tr>

    `;


    //================================================
    // CHANGE TABLE HEADER
    //================================================

    try{

        const table =
            body.closest("table");


        if(table){

            const headerRow =
                table.querySelector(
                    "thead tr"
                );


            if(headerRow){

                headerRow.innerHTML = `

                    <th>S.No.</th>

                    <th>Reg No</th>

                    <th>Student Name</th>

                    <th>Paper</th>

                    <th>Correct</th>

                    <th>Wrong</th>

                    <th>Unattempted</th>

                    <th>Result</th>

                    <th>Action</th>

                `;

            }

        }

    }

    catch(error){

        console.error(
            "Admin Header Error:",
            error
        );

    }


    //================================================
    // FETCH ADMIN RESULTS
    //================================================

    fetch(

        SCRIPT_URL +

        "?action=allResults" +

        "&adminToken=" +

        encodeURIComponent(
            adminToken
        )

    )

    .then(
        function(response){

            if(!response.ok){

                throw new Error(
                    "Server Error: " +
                    response.status
                );

            }

            return response.json();

        }
    )

    .then(
        function(data){

            console.log(
                "ADMIN THEORY RESULTS:",
                data
            );


            //================================================
            // ADMIN AUTHORIZATION CHECK
            //================================================

            if(
                data.status === "UNAUTHORIZED"
            ){

                alert(
                    "Admin verification required."
                );

                isAdminMode = false;

                adminToken = "";

                return;

            }


            //================================================
            // API ERROR
            //================================================

            if(
                data.status !== "SUCCESS"
            ){

                body.innerHTML = `

                    <tr>

                        <td
                            colspan="9"
                            style="
                                text-align:center;
                                padding:45px;
                                color:#dc2626;
                                font-weight:700;
                            "
                        >

                            Unable to load Admin Results.

                        </td>

                    </tr>

                `;

                return;

            }


            //================================================
            // GET RESULTS
            //================================================

            let results =
                Array.isArray(
                    data.results
                )
                ? data.results
                : [];


            //================================================
            // THEORY ONLY
            //
            // Practical / Viva / Notes /
            // Behaviour / Project are ignored.
            //================================================

            results =
                results.filter(
                    function(r){

                        const paper =
                            String(
                                r.paperName ||
                                r.paper ||
                                ""
                            )
                            .trim()
                            .toLowerCase();


                        // अगर paper में practical/viva
                        // आदि है तो उसे Admin Theory
                        // list में मत दिखाओ.

                        if(
                            paper.includes(
                                "practical"
                            ) ||
                            paper.includes(
                                "viva"
                            ) ||
                            paper.includes(
                                "notes"
                            ) ||
                            paper.includes(
                                "behaviour"
                            ) ||
                            paper.includes(
                                "project"
                            )
                        ){

                            return false;

                        }


                        return true;

                    }
                );


            //================================================
            // CLEAR TABLE
            //================================================

            body.innerHTML = "";


            //================================================
            // NO THEORY RESULTS
            //================================================

            if(
                results.length === 0
            ){

                body.innerHTML = `

                    <tr>

                        <td
                            colspan="9"
                            style="
                                text-align:center;
                                padding:45px;
                                color:#64748b;
                                font-size:17px;
                                font-weight:700;
                            "
                        >

                            No Theory Results Found.

                        </td>

                    </tr>

                `;

                return;

            }


            //================================================
            // CREATE THEORY RESULT ROWS
            //================================================

            results.forEach(
                function(
                    r,
                    index
                ){

                    const tr =
                        document.createElement(
                            "tr"
                        );


                    //========================================
                    // STUDENT INFORMATION
                    //========================================

                    const regNo =
                        r.regNo ||
                        r.registrationNo ||
                        "";


                    const studentName =
                        r.studentName ||
                        r.name ||
                        "";


                    const paperName =
                        r.paperName ||
                        r.paper ||
                        "";


                    //========================================
                    // THEORY RESULT
                    //========================================

                    const correct =
                        r.correct ??
                        r.correctAnswer ??
                        0;


                    const wrong =
                        r.wrong ??
                        r.incorrect ??
                        0;


                    const unattempted =
                        r.unattempted ??
                        r.notAttempted ??
                        0;


                    const result =
                        r.result ||
                        r.grade ||
                        "";


                    //========================================
                    // ROW
                    //========================================

                    tr.innerHTML = `

                        <td>

                            ${index + 1}

                        </td>


                        <td>

                            ${escapeAdminHTML(
                                regNo
                            )}

                        </td>


                        <td>

                            <strong>

                                ${escapeAdminHTML(
                                    studentName
                                )}

                            </strong>

                        </td>


                        <td>

                            ${escapeAdminHTML(
                                paperName
                            )}

                        </td>


                        <td>

                            <span
                                style="
                                    display:inline-block;
                                    min-width:35px;
                                    padding:5px 9px;
                                    border-radius:7px;
                                    background:#dcfce7;
                                    color:#15803d;
                                    font-weight:700;
                                "
                            >

                                ${escapeAdminHTML(
                                    correct
                                )}

                            </span>

                        </td>


                        <td>

                            <span
                                style="
                                    display:inline-block;
                                    min-width:35px;
                                    padding:5px 9px;
                                    border-radius:7px;
                                    background:#fee2e2;
                                    color:#dc2626;
                                    font-weight:700;
                                "
                            >

                                ${escapeAdminHTML(
                                    wrong
                                )}

                            </span>

                        </td>


                        <td>

                            <span
                                style="
                                    display:inline-block;
                                    min-width:35px;
                                    padding:5px 9px;
                                    border-radius:7px;
                                    background:#f1f5f9;
                                    color:#475569;
                                    font-weight:700;
                                "
                            >

                                ${escapeAdminHTML(
                                    unattempted
                                )}

                            </span>

                        </td>


                        <td>

                            <strong>

                                ${escapeAdminHTML(
                                    result
                                )}

                            </strong>

                        </td>


                        <td>

                            <button
                                type="button"
                                class="viewAnswersBtn"
                                onclick="
                                    openAdminAnswerDetails(
                                        '${escapeJS(regNo)}',
                                        '${escapeJS(paperName)}'
                                    )
                                "
                            >

                                View Answers

                            </button>

                        </td>

                    `;


                    body.appendChild(
                        tr
                    );

                }
            );

        }
    )

    .catch(
        function(error){

            console.error(
                "Admin Theory Result Error:",
                error
            );


            body.innerHTML = `

                <tr>

                    <td
                        colspan="9"
                        style="
                            text-align:center;
                            padding:45px;
                            color:#dc2626;
                            font-weight:700;
                        "
                    >

                        Unable to connect with server.

                    </td>

                </tr>

            `;

        }
    );

}
//====================================================
// SAFE HTML
//====================================================

function escapeAdminHTML(value){

    if(
        value === null ||
        value === undefined
    ){

        return "";

    }


    return String(value)

        .replace(/&/g,"&amp;")

        .replace(/</g,"&lt;")

        .replace(/>/g,"&gt;")

        .replace(/"/g,"&quot;")

        .replace(/'/g,"&#039;");

}


//====================================================
// SAFE JAVASCRIPT STRING
//====================================================

function escapeJS(value){

    if(
        value === null ||
        value === undefined
    ){

        return "";

    }


    return String(value)

        .replace(/\\/g,"\\\\")

        .replace(/'/g,"\\'")

        .replace(/"/g,'\\"')

        .replace(/\r/g,"")

        .replace(/\n/g,"\\n");

}
//====================================================
// OPEN ADMIN ANSWER DETAILS
// ADMIN ONLY
//====================================================

function openAdminAnswerDetails(
    regNo,
    paperName
){
     hideStudentLoginForAdmin();

    // -----------------------------------------------
    // SECURITY CHECK
    // -----------------------------------------------

    if(isAdminMode !== true){

        alert(
            "Admin verification required."
        );

        return;

    }


    if(
        !regNo ||
        !paperName
    ){

        alert(
            "Student details not available."
        );

        return;

    }


    // -----------------------------------------------
    // HIDE RESULT LIST
    // -----------------------------------------------

    document
        .getElementById("studentResultPage")
        ?.classList.add("hidden");


    // -----------------------------------------------
    // SHOW ANSWER PAGE
    // -----------------------------------------------

    const answerPage =
        document.getElementById(
            "adminAnswerDetailsPage"
        );


    if(!answerPage){

        alert(
            "Answer Review page not found in HTML."
        );

        return;

    }


    answerPage.classList.remove(
        "hidden"
    );


    // -----------------------------------------------
    // LOADING
    // -----------------------------------------------

    const container =
        document.getElementById(
            "adminAnswerDetailsContainer"
        );


    if(container){

        container.innerHTML = `

            <div class="answerLoading">

                <div class="loadingSpinner"></div>

                <p>
                    Loading Answer Details...
                </p>

            </div>

        `;

    }


    // -----------------------------------------------
    // LOAD DETAILS
    // -----------------------------------------------

    fetch(
        SCRIPT_URL +
        "?action=adminAnswerDetails" +
        "&adminToken=" +
    encodeURIComponent(adminToken) +
        "&regNo=" +
        encodeURIComponent(regNo) +
        "&paper=" +
        encodeURIComponent(paperName)
    )

    .then(function(res){

        return res.json();

    })

    .then(function(data){

        console.log(
            "ANSWER DETAILS:",
            data
        );


        if(
            data.status !== "SUCCESS"
        ){

            showAnswerDetailsError(
                data.status
            );

            return;

        }


        renderAdminAnswerDetails(
            data
        );

    })

    .catch(function(error){

        console.error(
            "Answer Details Error:",
            error
        );


        showAnswerDetailsError(
            "CONNECTION_ERROR"
        );

    });

}
//====================================================
// RENDER ADMIN ANSWER DETAILS
//====================================================

function renderAdminAnswerDetails(data){

    // -----------------------------------------------
    // STUDENT INFO
    // -----------------------------------------------

    setAnswerText(
        "answerStudentName",
        data.name ||
        data.studentName ||
        "--"
    );


    setAnswerText(
        "answerRegNo",
        data.regNo ||
        "--"
    );


    setAnswerText(
        "answerPaperName",
        data.paper ||
        data.paperName ||
        "--"
    );


    setAnswerText(
        "answerSubmitDate",
        data.date ||
        data.submitDate ||
        data.resultDate ||
        "--"
    );


    // -----------------------------------------------
    // DETAILS
    // -----------------------------------------------

    const details =
        Array.isArray(data.details)
        ? data.details
        : [];


    let correct = 0;
    let wrong = 0;
    let unattempted = 0;


    details.forEach(
        function(item){

            const status =
                String(
                    item.status ||
                    ""
                )
                .trim()
                .toUpperCase();


            if(status === "CORRECT"){

                correct++;

            }

            else if(status === "WRONG"){

                wrong++;

            }

            else{

                unattempted++;

            }

        }
    );


    // -----------------------------------------------
    // SUMMARY
    // -----------------------------------------------

    setAnswerText(
        "answerTotal",
        details.length
    );


    setAnswerText(
        "answerCorrect",
        correct
    );


    setAnswerText(
        "answerWrong",
        wrong
    );


    setAnswerText(
        "answerUnattempted",
        unattempted
    );


    // -----------------------------------------------
    // QUESTION CONTAINER
    // -----------------------------------------------

    const container =
        document.getElementById(
            "adminAnswerDetailsContainer"
        );


    if(!container){

        return;

    }


    if(details.length === 0){

        container.innerHTML = `

            <div class="answerEmpty">

                <div class="answerEmptyIcon">
                    📭
                </div>

                <h3>
                    No Answer Details Found
                </h3>

                <p>
                    Question-wise answer data
                    is not available.
                </p>

            </div>

        `;

        return;

    }


    let html = "";


    details.forEach(
        function(item,index){

            const qNo =
                item.qNo ||
                item.questionNo ||
                index + 1;


            const question =
                item.question ||
                "Question not available";


            const studentAnswer =
                item.studentAnswer ||
                item.answer ||
                "";


            const correctAnswer =
                item.correctAnswer ||
                "";


            const status =
                String(
                    item.status ||
                    "UNATTEMPTED"
                )
                .trim()
                .toUpperCase();


            let statusClass =
                "statusUnattempted";


            let statusText =
                "⚪ UNATTEMPTED";


            if(status === "CORRECT"){

                statusClass =
                    "statusCorrect";

                statusText =
                    "✓ CORRECT";

            }

            else if(status === "WRONG"){

                statusClass =
                    "statusWrong";

                statusText =
                    "✕ WRONG";

            }


            const studentDisplay =
                String(
                    studentAnswer
                ).trim() === ""
                ? "Not Attempted"
                : studentAnswer;


            html += `

                <div
                    class="adminAnswerCard"
                >


                    <!-- HEADER -->

                    <div
                        class="answerQuestionHeader"
                    >

                        <div
                            class="questionNumber"
                        >

                            <div
                                class="
                                    questionNumberBadge
                                "
                            >
                                ${escapeAdminHTML(
                                    qNo
                                )}
                            </div>

                            <span>
                                Question
                                ${escapeAdminHTML(
                                    qNo
                                )}
                            </span>

                        </div>


                        <div
                            class="
                                answerStatusBadge
                                ${statusClass}
                            "
                        >

                            ${statusText}

                        </div>

                    </div>


                    <!-- BODY -->

                    <div
                        class="answerQuestionBody"
                    >

                        <div
                            class="answerQuestionText"
                        >

                            ${escapeAdminHTML(
                                question
                            )}

                        </div>


                        <div
                            class="
                                answerCompareGrid
                            "
                        >


                            <!-- STUDENT ANSWER -->

                            <div
                                class="
                                    answerBox
                                    studentAnswerBox
                                "
                            >

                                <div
                                    class="answerBoxTitle"
                                >
                                    Student Answer
                                </div>

                                <div
                                    class="answerValue"
                                >

                                    ${escapeAdminHTML(
                                        studentDisplay
                                    )}

                                </div>

                            </div>


                            <!-- CORRECT ANSWER -->

                            <div
                                class="
                                    answerBox
                                    correctAnswerBox
                                "
                            >

                                <div
                                    class="answerBoxTitle"
                                >
                                    Correct Answer
                                </div>

                                <div
                                    class="answerValue"
                                >

                                    ${escapeAdminHTML(
                                        correctAnswer ||
                                        "Not Available"
                                    )}

                                </div>

                            </div>


                        </div>

                    </div>

                </div>

            `;

        }
    );


    container.innerHTML = html;


    // Scroll to top

    window.scrollTo({

        top:0,

        behavior:"smooth"

    });

}


//====================================================
// CLOSE ADMIN VERIFICATION
//====================================================

function closeAdminVerify(){

    document
        .getElementById("adminVerifyPage")
        ?.classList.add("hidden");

    const codeBox =
        document.getElementById("adminVerifyCode");

    if(codeBox){

        codeBox.value = "";

    }
isAdminMode = false;
    adminToken = "";

}


//=========================================
// VERIFY MARKSHEET
//=========================================

function openMarksheet(studentID, paper, examDate){

    if(!examDate){

        alert(
            "Please select an examination date first."
        );

        return;
    }


    fetch(
        SCRIPT_URL +
        "?action=marksheet" +
        "&id=" +
        encodeURIComponent(studentID) +
        "&paper=" +
        encodeURIComponent(paper) +
        "&examDate=" +
        encodeURIComponent(examDate)
    )

    .then(res => res.json())

    .then(function(data){

        console.log(
            "MARKSHEET RESPONSE:",
            data
        );


        if(data.status !== "SUCCESS"){

            if(data.status === "MARKSHEET_BLOCKED"){

                alert(
                    data.message ||
                    "Your marksheet cannot be displayed. Please contact IKON Management."
                );

            }
            else if(
                data.status ===
                "MARKSHEET_NOT_FOUND"
            ){

                alert(
                    "Marksheet not found for the selected examination date."
                );

            }
            else{

                alert(
                    "Invalid Student ID"
                );

            }

            return;
        }


        fillMarksheet(data);

    })

    .catch(function(err){

        console.log(err);

        alert(
            "Unable to load Marksheet."
        );

    });

}
function verifyMarksheet(paper){

    // Date must be selected
    if(
        typeof selectedStudentResultDate ===
        "undefined" ||
        !selectedStudentResultDate
    ){

        alert(
            "Please select an examination date first."
        );

        return;
    }


    const id =
        prompt(
            "Enter Student ID"
        );


    if(id == null){

        return;
    }


    if(id.trim() == ""){

        alert(
            "Please Enter Student ID"
        );

        return;
    }


    openMarksheet(
        id.trim(),
        paper,
        selectedStudentResultDate
    );

}
//====================================================
// FILL MARKSHEET
//====================================================

//====================================================
// FILL MARKSHEET
//====================================================

function fillMarksheet(m){

    //================================================
    // HIDE RESULT VERIFICATION PAGE
    //================================================

    const resultVerifyPage =
        document.getElementById("resultVerifyPage");

    if(resultVerifyPage){

        resultVerifyPage.classList.add("hidden");

        resultVerifyPage.style.setProperty(
            "display",
            "none",
            "important"
        );

    }


    //================================================
    // HIDE STUDENT RESULT PAGE
    //================================================

    const studentResultPage =
        document.getElementById("studentResultPage");

    if(studentResultPage){

        studentResultPage.classList.add("hidden");

        studentResultPage.style.setProperty(
            "display",
            "none",
            "important"
        );

    }


    //================================================
    // SHOW MARKSHEET PAGE
    //================================================

    const marksheetPage =
        document.getElementById("marksheetPage");

    if(marksheetPage){

        marksheetPage.classList.remove("hidden");

        marksheetPage.style.setProperty(
            "display",
            "block",
            "important"
        );

    }


    //================================================
    // STUDENT DETAILS
    //================================================

    const mkMarksheetNo =
        document.getElementById("mkMarksheetNo");

    if(mkMarksheetNo){
        mkMarksheetNo.textContent =
            m.marksheetNo || "";
    }


    const mkRegNo =
        document.getElementById("mkRegNo");

    if(mkRegNo){
        mkRegNo.textContent =
            m.regNo || "";
    }


    const mkStudentName =
        document.getElementById("mkStudentName");

    if(mkStudentName){
        mkStudentName.textContent =
            m.studentName || "";
    }


    const mkCourse =
        document.getElementById("mkCourse");

    if(mkCourse){
        mkCourse.textContent =
            m.course || "";
    }


    const mkPaperName =
        document.getElementById("mkPaperName");

    if(mkPaperName){
        mkPaperName.textContent =
            m.paperName || "";
    }


    const mkResultDate =
        document.getElementById("mkResultDate");

    if(mkResultDate){
        mkResultDate.textContent =
            m.resultDate || "";
    }


    const mkIssueDate =
        document.getElementById("mkIssueDate");

    if(mkIssueDate){
        mkIssueDate.textContent =
            m.issueDate || "";
    }


    const mkExamDate =
        document.getElementById("mkExamDate");

    if(mkExamDate){
        mkExamDate.textContent =
            m.examDate || "";
    }


    const mkExamCode =
        document.getElementById("mkExamCode");

    if(mkExamCode){
        mkExamCode.textContent =
            m.examCode || "";
    }


    //================================================
    // MARKS
    //================================================

    const mkTheory =
        document.getElementById("mkTheory");

    if(mkTheory){
        mkTheory.textContent =
            m.theory || "";
    }


    const mkPractical =
        document.getElementById("mkPractical");

    if(mkPractical){
        mkPractical.textContent =
            m.practical || "";
    }


    const mkViva =
        document.getElementById("mkViva");

    if(mkViva){
        mkViva.textContent =
            m.viva || "";
    }


    const mkNotes =
        document.getElementById("mkNotes");

    if(mkNotes){
        mkNotes.textContent =
            m.notes || "";
    }


    const mkBehaviour =
        document.getElementById("mkBehaviour");

    if(mkBehaviour){
        mkBehaviour.textContent =
            m.behaviour || "";
    }


    const mkProject =
        document.getElementById("mkProject");

    if(mkProject){
        mkProject.textContent =
            m.project || "";
    }


    const mkTotal =
        document.getElementById("mkTotal");

    if(mkTotal){
        mkTotal.textContent =
            m.totalMarks || "";
    }


    const mkPercentage =
        document.getElementById("mkPercentage");

    if(mkPercentage){
        mkPercentage.textContent =
            m.percentage || "";
    }


    const mkGrade =
        document.getElementById("mkGrade");

    if(mkGrade){
        mkGrade.textContent =
            m.grade || "";
    }


    const mkResult =
        document.getElementById("mkResult");

    if(mkResult){
        mkResult.textContent =
            m.result || "";
    }

applyMarksheetResultStyle(
    document.querySelector("#marksheetPage .marksheet"),
    m.grade,
    m.result
);
    //================================================
    // STUDENT IMAGE
    //================================================

    const photo =
        document.getElementById("mkStudentPhoto");

    if(photo){

        photo.src =
            (m.regNo || "") + ".jpeg";

        photo.onerror =
            function(){

                this.onerror = null;

                this.src =
                    "no-photo.jpeg";

            };

    }


    //================================================
    // QR CODE
    //================================================

    const qr =
        document.getElementById("mkQRCode");

    if(qr){

        const verifyURL =
            window.location.origin +
            window.location.pathname +
            "?verifyQR=" +
            encodeURIComponent(
                m.regNo || ""
            ) +
            "&paper=" +
            encodeURIComponent(
                m.paperName || ""
            );


        generateMarksheetQR(
            verifyURL
        );

    }


    //================================================
    // SCROLL TO TOP
    //================================================

    window.scrollTo({

        top: 0,

        behavior: "smooth"

    });

}
//====================================================
// FORMAT MARKSHEET DATE
//====================================================

function formatMarksheetDate(value){

    if(
        value === null ||
        value === undefined ||
        String(value).trim() === ""
    ){
        return "";
    }

    const date = String(value).trim();

    // YYYY-MM-DD
    let match = date.match(
        /^(\d{4})-(\d{1,2})-(\d{1,2})/
    );

    if(match){

        return (
            String(match[3]).padStart(2,"0") +
            "-" +
            String(match[2]).padStart(2,"0") +
            "-" +
            match[1]
        );

    }

    // Google Sheet / ISO Date
    const d = new Date(date);

    if(!isNaN(d.getTime())){

        return (
            String(d.getUTCDate()).padStart(2,"0") +
            "-" +
            String(d.getUTCMonth() + 1).padStart(2,"0") +
            "-" +
            d.getUTCFullYear()
        );

    }

    return date;
}

//====================================================
// LOAD MARKSHEET
//====================================================


//====================================================
// RESULT MODULE PART 2B
// FILL MARKSHEET
//====================================================




//====================================================
// BACK TO RESULT VERIFY
//====================================================

function backToResultVerify(){

    // Selected exam date completely reset
    selectedStudentResultDate = "";

    // Date dropdown reset
    const dateSelect =
        document.getElementById("studentExamDateSelect");

    if(dateSelect){
        dateSelect.value = "";
    }

    // Date message reset
    const dateMessage =
        document.getElementById("studentExamDateMessage");

    if(dateMessage){
        dateMessage.textContent =
            "Please select an examination date to view results.";
    }

    // Result table clear + hide
    if(typeof clearStudentResultTable === "function"){
        clearStudentResultTable();
    }

    // Result page hide
    const studentResultPage =
        document.getElementById("studentResultPage");

    if(studentResultPage){
        studentResultPage.style.display = "none";
    }

    // Marksheet hide
    const marksheetPage =
        document.getElementById("marksheetPage");

    if(marksheetPage){
        marksheetPage.style.display = "none";
    }

    // Verification page show
    const resultVerificationPage =
        document.getElementById("resultVerifyPage");

    if(resultVerificationPage){
        resultVerificationPage.style.display = "block";
    }
}

//====================================================
// SEARCH RESULT
//====================================================

function searchResult(){
    

    const txt = document
    .getElementById("searchResult")
    .value
    .toUpperCase();

    const rows =
    document.querySelectorAll(
        "#resultTableBody tr"
    );

    rows.forEach(function(row){

        row.style.display =
        row.innerText
        .toUpperCase()
        .includes(txt)
        ? ""
        : "none";

    });

}
//====================================================
// LEADERBOARD
//====================================================

function openLeaderboard(){
      // -----------------------------------------------
    // CANCEL ANY OLD RESULT PAGE REQUEST
    // -----------------------------------------------

    resultNavigationToken++;

    //------------------------------------------------
    // HIDE RESULT LIST
    //------------------------------------------------

    document
        .getElementById("studentResultPage")
        ?.classList.add("hidden");


    //------------------------------------------------
    // SHOW LEADERBOARD
    //------------------------------------------------

    document
        .getElementById("leaderboardPage")
        ?.classList.remove("hidden");


    //------------------------------------------------
    // RESET
    //------------------------------------------------

    const select =
        document.getElementById(
            "leaderboardPaperSelect"
        );

    if(select){

        select.innerHTML = `

            <option value="">
                -- Select Paper --
            </option>

        `;

    }
//================================================
// RESET LEADERBOARD TABLE
//================================================

const table =
    document.getElementById(
        "leaderboardTableContainer"
    );

const empty =
    document.getElementById(
        "leaderboardEmpty"
    );

const loading =
    document.getElementById(
        "leaderboardLoading"
    );

const body =
    document.getElementById(
        "leaderboardTableBody"
    );


// Hide old leaderboard table
if(table){

    table.classList.add("hidden");

}


// Hide old empty message
if(empty){

    empty.classList.add("hidden");

}


// Hide loading
if(loading){

    loading.classList.add("hidden");

}


// Clear old rows
if(body){

    body.innerHTML = "";

}

    //------------------------------------------------
    // LOAD PAPERS
    //------------------------------------------------

    fetch(
        SCRIPT_URL +
        "?action=leaderboard"
    )

    .then(function(res){

        return res.json();

    })

    .then(function(data){

        console.log(
            "LEADERBOARD PAPERS:",
            data
        );


        if(
            data.status !==
            "SUCCESS"
        ){

            alert(
                "Unable to load Leaderboard."
            );

            return;

        }


        //------------------------------------------------
        // ADD PAPERS
        //------------------------------------------------

        if(
            select &&
            data.papers
        ){

            data.papers.forEach(
                function(paper){

                    const option =
                        document.createElement(
                            "option"
                        );

                    option.value =
                        paper;

                    option.textContent =
                        paper;

                    select.appendChild(
                        option
                    );

                }
            );

        }

    })

    .catch(function(error){

        console.log(
            "Leaderboard Error:",
            error
        );

        alert(
            "Unable to connect with server."
        );

    });

}
//====================================================
// PRINT MARKSHEET
//====================================================

//====================================================
// PRINT MARKSHEET
//====================================================

function printMarksheet(){

    const marksheet =
        document.getElementById("marksheetPage");

    if(!marksheet){

        alert("Marksheet not found.");

        return;
    }


    // Remove previous print modes
    document.body.classList.remove(
        "print-hall-ticket",
        "print-marksheet"
    );


    // Activate Marksheet print mode
    document.body.classList.add(
        "print-marksheet"
    );


    // Print after CSS is applied
    setTimeout(function(){

        window.print();

    }, 100);


    // Remove print mode after printing
    window.onafterprint = function(){

        document.body.classList.remove(
            "print-marksheet"
        );

    };

}
function generateMarksheetQR(data){

    const temp = document.createElement("div");

    new QRCode(temp,{
        text:data,
        width:150,
        height:150,
        correctLevel:QRCode.CorrectLevel.H
    });

    setTimeout(function(){

        const img = temp.querySelector("img");
        const canvas = temp.querySelector("canvas");

        const qr = document.getElementById("mkQRCode");

        if(img){

            qr.src = img.src;

        }
        else if(canvas){

            qr.src = canvas.toDataURL("image/png");

        }

    },100);

}
async function downloadPDF() {

    const { jsPDF } = window.jspdf;

    const original = document.querySelector(".marksheet");

    if (!original) {
        alert("Marksheet not found.");
        return;
    }

    const buttons = document.querySelector(".mkActionButtons");
    if (buttons) buttons.style.display = "none";

    try {

        // ===== Temporary Wrapper =====

        const wrapper = document.createElement("div");

        wrapper.style.position = "fixed";
        wrapper.style.left = "-10000px";
        wrapper.style.top = "0";
        wrapper.style.background = "#ffffff";
        wrapper.style.padding = "25px";
        wrapper.style.display = "inline-block";

        const clone = original.cloneNode(true);

        // ===== PDF Signature Images Fix =====

        const signImg = clone.querySelector(".mkSignImage");

        if (signImg) {

            signImg.removeAttribute("width");
            signImg.removeAttribute("height");

            signImg.style.width = "170px";
            signImg.style.height = "auto";
            signImg.style.maxHeight = "90px";
            signImg.style.objectFit = "contain";
            signImg.style.display = "block";
            signImg.style.margin = "0 auto 8px auto";

        }

        const issuedImg = clone.querySelector(".mkIssuedImage");

        if (issuedImg) {

            issuedImg.removeAttribute("width");
            issuedImg.removeAttribute("height");

            issuedImg.style.width = "165px";
            issuedImg.style.height = "auto";
            issuedImg.style.maxHeight = "120px";
            issuedImg.style.objectFit = "contain";
            issuedImg.style.display = "block";
            issuedImg.style.margin = "0 auto 8px auto";

        }

        // Hide HTML watermark
        const cloneWatermark = clone.querySelector(".mkWatermark");

        if (cloneWatermark) {
            cloneWatermark.style.display = "none";
        }

        clone.style.margin = "0";
        clone.style.boxShadow = "none";

        wrapper.appendChild(clone);

        document.body.appendChild(wrapper);

        const canvas = await html2canvas(wrapper, {

            scale: 3,

            useCORS: true,

            allowTaint: true,

            backgroundColor: "#ffffff",

            scrollX: 0,

            scrollY: 0,

            imageTimeout: 0,

            logging: false

        });

        document.body.removeChild(wrapper);

        // ===== Canvas =====

        const ctx = canvas.getContext("2d");

        const logo = new Image();

        logo.crossOrigin = "anonymous";

        logo.src = "ikon.jpg";

        await new Promise(resolve => {

            logo.onload = resolve;
            logo.onerror = resolve;

        });

        if (logo.complete && logo.naturalWidth > 0) {

            ctx.save();

            ctx.globalAlpha = 0.12;
                        // ===== Watermark Position =====

            const padding = 25;

            const sheetWidth = canvas.width - (padding * 2);
            const sheetHeight = canvas.height - (padding * 2);

            const wmWidth = sheetWidth * 0.46;
            const wmHeight = wmWidth * logo.height / logo.width;

            const x = padding + ((sheetWidth - wmWidth) / 2);
            const y = padding + ((sheetHeight - wmHeight) / 2);

            ctx.translate(
                x + (wmWidth / 2),
                y + (wmHeight / 2)
            );

            ctx.rotate(-12 * Math.PI / 180);

            ctx.drawImage(
                logo,
                -wmWidth / 2,
                -wmHeight / 2,
                wmWidth,
                wmHeight
            );

            ctx.restore();

        }

        // ===== PDF =====

        const pdf = new jsPDF({

            orientation: "portrait",

            unit: "mm",

            format: "a4",

            compress: true

        });

        const margin = 8;

        const pageWidth = 210;

        const printableWidth = pageWidth - (margin * 2);

        const imgWidth = printableWidth;

        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        const imgData = canvas.toDataURL(
            "image/jpeg",
            1.0
        );

        pdf.addImage(

            imgData,

            "JPEG",

            margin,

            margin,

            imgWidth,

            imgHeight,

            "",

            "FAST"

        );

        saveAs(

            pdf.output("blob"),

            "IKON_Marksheet.pdf"

        );

    }

    catch (e) {

        console.error(e);

        alert("PDF generation failed.");

    }

    finally {

        if (buttons) {

            buttons.style.display = "flex";

        }

    }

}


//====================================================
// PRINT SHORTCUT
//====================================================

document.addEventListener("keydown",function(e){

    if(

        e.ctrlKey &&

        e.key.toLowerCase()=="p"

    ){

        const page =
        document.getElementById("marksheetPage");

        if(

            page &&

            !page.classList.contains("hidden")

        ){

            e.preventDefault();

            printMarksheet();

        }

    }

});

function backToResultVerify(){

    // When returning from a marksheet, go back to the result table
    // and preserve the already selected examination date.
    if(
        typeof selectedStudentResultDate !== "undefined" &&
        selectedStudentResultDate
    ){
        backToResultList();
        return;
    }

    // Legacy fallback: no date has been selected, so return to verification.
    const resultPage = document.getElementById("studentResultPage");
    if(resultPage){
        resultPage.classList.add("hidden");
        resultPage.style.setProperty("display","none","important");
    }

    const marksheetPage = document.getElementById("marksheetPage");
    if(marksheetPage){
        marksheetPage.classList.add("hidden");
        marksheetPage.style.setProperty("display","none","important");
    }

    const verifyPage = document.getElementById("resultVerifyPage");
    if(verifyPage){
        verifyPage.classList.remove("hidden");
        verifyPage.style.removeProperty("display");
        verifyPage.style.removeProperty("visibility");
        verifyPage.style.removeProperty("pointer-events");
    }

    const search = document.getElementById("searchResult");
    if(search){
        search.value = "";
    }

    if(typeof clearStudentResultTable === "function"){
        clearStudentResultTable();
    }
}

function checkQRVerification(){

    const params = new URLSearchParams(window.location.search);

    const regNo = params.get("verifyQR");
    const paper = params.get("paper");

    if(!regNo || !paper){
        return;
    }

    fetch(
        SCRIPT_URL +
        "?action=verifyQR" +
        "&regNo=" + encodeURIComponent(regNo) +
        "&paper=" + encodeURIComponent(paper)
    )

    .then(res=>res.json())

    .then(function(data){

        if(data.status!="SUCCESS"){

            alert("Invalid QR Code");

            return;

        }

        // Hide All Pages

        document.getElementById("loginPage")?.classList.add("hidden");
        document.getElementById("resultVerifyPage")?.classList.add("hidden");
        document.getElementById("studentResultPage")?.classList.add("hidden");
        document.getElementById("marksheetPage")?.classList.add("hidden");

        // Show QR Page

        document.getElementById("qrVerifyPage")
        ?.classList.remove("hidden");

        // Fill Details

        document.getElementById("qrRegNo").textContent=data.regNo;
        document.getElementById("qrStudentName").textContent=data.studentName;
        document.getElementById("qrCourse").textContent=data.course;
        document.getElementById("qrPaper").textContent=data.paperName;
        document.getElementById("qrTotal").textContent=data.totalMarks;
        document.getElementById("qrPercentage").textContent=data.percentage;
        document.getElementById("qrGrade").textContent=data.grade;
        document.getElementById("qrResult").textContent=data.result;
        document.getElementById("qrIssueDate").textContent=data.issueDate;

    })

    .catch(function(err){

        console.log(err);

        alert("Verification Failed.");

    });

}
//====================================================
// END RESULT MODULE
//====================================================
//====================================================
// BACK TO EXAM TYPE PAGE
//====================================================

//====================================================
// BACK TO EXAM TYPE PAGE
//====================================================

function backToExamType(){

    //================================================
    // STOP TIMERS / CHECKERS
    //================================================

    if(typeof stopPracticalTimer === "function"){
        stopPracticalTimer();
    }

    if(typeof stopStatusChecker === "function"){
        stopStatusChecker();
    }


    //================================================
    // HIDE THEORY PAPER PAGE
    //================================================

    const theoryPaperPage =
        document.getElementById("theoryPaperPage");

    if(theoryPaperPage){

        theoryPaperPage.classList.add("hidden");

        theoryPaperPage.style.setProperty(
            "display",
            "none",
            "important"
        );
    }


    //================================================
    // HIDE PRACTICAL PAPER PAGE
    //================================================

    const practicalPaperPage =
        document.getElementById("practicalPaperPage");

    if(practicalPaperPage){

        practicalPaperPage.classList.add("hidden");

        practicalPaperPage.style.setProperty(
            "display",
            "none",
            "important"
        );
    }


    //================================================
    // HIDE PRACTICAL EXAM PAGE
    //================================================

    const practicalPage =
        document.getElementById("practicalPage");

    if(practicalPage){

        practicalPage.classList.add("hidden");

        practicalPage.style.setProperty(
            "display",
            "none",
            "important"
        );
    }


    //================================================
    // HIDE VERIFICATION PAGES
    //================================================

    const verificationPage =
        document.getElementById("verificationPage");

    if(verificationPage){

        verificationPage.classList.add("hidden");

        verificationPage.style.setProperty(
            "display",
            "none",
            "important"
        );
    }


    const practicalVerificationPage =
        document.getElementById(
            "practicalVerificationPage"
        );

    if(practicalVerificationPage){

        practicalVerificationPage.classList.add("hidden");

        practicalVerificationPage.style.setProperty(
            "display",
            "none",
            "important"
        );
    }


    //================================================
    // HIDE OTHER EXAM PAGES
    //================================================

    const instructionPage =
        document.getElementById("instructionPage");

    if(instructionPage){

        instructionPage.classList.add("hidden");

        instructionPage.style.setProperty(
            "display",
            "none",
            "important"
        );
    }


    const waitingPage =
        document.getElementById("waitingPage");

    if(waitingPage){

        waitingPage.classList.add("hidden");

        waitingPage.style.setProperty(
            "display",
            "none",
            "important"
        );
    }


    const testPage =
        document.getElementById("testPage");

    if(testPage){

        testPage.classList.add("hidden");

        testPage.style.setProperty(
            "display",
            "none",
            "important"
        );
    }


    const successPage =
        document.getElementById("successPage");

    if(successPage){

        successPage.classList.add("hidden");

        successPage.style.setProperty(
            "display",
            "none",
            "important"
        );
    }


    //================================================
    // SHOW EXAM TYPE PAGE
    //================================================

    const examTypePage =
        document.getElementById("examTypePage");

    if(examTypePage){

        examTypePage.classList.remove("hidden");

        // IMPORTANT
        // Remove old display:none
        examTypePage.style.removeProperty("display");
    }


    //================================================
    // CLEAR INPUTS
    //================================================

    const idBox =
        document.getElementById("studentIdInput");

    if(idBox){
        idBox.value = "";
    }


    const practicalIdBox =
        document.getElementById(
            "practicalStudentIdInput"
        );

    if(practicalIdBox){
        practicalIdBox.value = "";
    }


    //================================================
    // SCROLL TOP
    //================================================

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}
//====================================================
// SUBMIT PRACTICAL
//====================================================

//====================================================
// PRACTICAL SUBMIT LOCK
//====================================================

let practicalSubmitInProgress = false;

//====================================================
// SUBMIT PRACTICAL
//====================================================

async function submitPractical(autoSubmit = false){

    // Prevent double click / duplicate submission
    if(practicalSubmitInProgress){
        return;
    }


    if(!autoSubmit){

        const ok = confirm(
            "Are you sure you want to submit Practical Examination?"
        );

        if(!ok) return;
    }


    // Lock immediately
    practicalSubmitInProgress = true;


    stopPracticalTimer();


    const btn =
        document.querySelector(".submitPracticalBtn");


    if(btn){

        btn.disabled = true;
        btn.innerHTML = "Uploading...";

    }


    //---------------------------------------
    // Read All Screenshot Inputs
    //---------------------------------------

    const inputs =
        document.querySelectorAll(".prScreenshot");


    let files = [];


    for(const input of inputs){


        // Auto submit me jis question ka screenshot nahi hai
        // usko skip karo
        if(input.files.length === 0){

            if(autoSubmit){
                continue;
            }


            alert(
                "Please upload screenshot for every question."
            );


            // Unlock because submission did not happen
            practicalSubmitInProgress = false;


            if(btn){

                btn.disabled = false;
                btn.innerHTML = "Submit Practical";

            }

            return;
        }


        const file =
            input.files[0];


        const base64 =
            await fileToBase64(file);



        //---------------------------------------
        // Get Question Short Name
        //---------------------------------------

        const fullQuestion =
            decodeURIComponent(
                input.dataset.question || ""
            );


        const shortQuestion =
            fullQuestion
                .replace(/[^a-zA-Z0-9\s]/g,"")
                .trim()
                .split(/\s+/)
                .slice(0,7)
                .join("_");



        //---------------------------------------
        // Prepare File
        //---------------------------------------

        files.push({

            topic:
                input.dataset.topic,


            fileName:

                regNo+"_"+

                studentName.replace(/\s+/g,"")+"_"+

                paperName.replace(
                    /[^a-zA-Z0-9\s]/g,"_"
                )+"_"+

                shortQuestion+

                "."+

                file.name.split(".").pop(),


            mimeType:
                file.type,


            base64:
                base64.split(",")[1]

        });

    }



    //---------------------------------------
    // Send to Apps Script
    //---------------------------------------

    const payload = {

        action:"submitPractical",

        regNo:regNo,

        studentName:studentName,

        studentId:studentId,

        course:courseName,

        paper:paperName,

        files:files

    };



    try{

        const response =
            await fetch(SCRIPT_URL,{

                method:"POST",

                body:JSON.stringify(payload)

            });


        const result =
            await response.text();


        console.log("Practical Submit:", result);



        //---------------------------------------
        // SUCCESS
        //---------------------------------------

        if(result === "SUCCESS" ||
           result === "ALREADY_SUBMITTED"){

            stopPracticalTimer();


            document
                .getElementById("practicalPage")
                ?.classList.add("hidden");


            showSuccess();


            // Keep locked
            practicalSubmitInProgress = true;


            return;
        }



        //---------------------------------------
        // SERVER ERROR
        //---------------------------------------

        alert(
            "Submission Failed:\n\n" + result
        );


        // Allow retry only if server actually
        // rejected the submission
        practicalSubmitInProgress = false;


        if(btn){

            btn.disabled = false;
            btn.innerHTML = "Submit Practical";

        }

    }


    catch(err){

        console.log("Practical Upload Error:", err);


        /*
         * IMPORTANT:
         * Network error ke baad immediately retry
         * nahi karenge.
         *
         * Isse duplicate Drive uploads / Sheet
         * writes aur rate-limit load kam hoga.
         */

        alert(
            "Upload could not be confirmed.\n\n" +
            "Please check your internet connection " +
            "and contact the administrator."
        );


        /*
         * Button ko pending state me rakho.
         * Same submission ko baar-baar POST nahi karna.
         */

        if(btn){

            btn.disabled = true;
            btn.innerHTML = "Submission Pending...";

        }


        // Keep locked
        practicalSubmitInProgress = true;

    }

}
//====================================================
// FILE TO BASE64
//====================================================

function fileToBase64(file){

    return new Promise(function(resolve,reject){

        const reader =
            new FileReader();

        reader.onload=function(){

            resolve(reader.result);

        };

        reader.onerror=reject;

        reader.readAsDataURL(file);

    });

}
//====================================================
// OPEN THEORY PAPER PAGE
//====================================================

function openTheoryPaperPage(){

    const examTypePage =
        document.getElementById("examTypePage");

    const theoryPaperPage =
        document.getElementById("theoryPaperPage");


    //================================================
    // HIDE EXAM TYPE PAGE
    //================================================

    if(examTypePage){

        examTypePage.classList.add("hidden");

        examTypePage.style.setProperty(
            "display",
            "none",
            "important"
        );
    }


    //================================================
    // SHOW THEORY PAPER PAGE
    //================================================

    if(theoryPaperPage){

        theoryPaperPage.classList.remove("hidden");

        // VERY IMPORTANT
        // Remove old inline display:none
        theoryPaperPage.style.removeProperty("display");
    }


    //================================================
    // LOAD THEORY PAPERS
    //================================================

    const select =
        document.getElementById("theoryPaperSelect");

    if(!select) return;


    select.innerHTML =
        "<option value=''>-- Select Theory Paper --</option>";


    theoryPapers.forEach(function(p){

        const option =
            document.createElement("option");

        option.value = p;

        option.textContent = p;

        select.appendChild(option);

    });


    //================================================
    // SCROLL TOP
    //================================================

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}
//====================================================
// OPEN PRACTICAL PAPER PAGE
//====================================================

function openPracticalPaperPage(){

    fetch(
        SCRIPT_URL +
        "?action=practicalStatus"
    )

    .then(res => res.json())

    .then(function(data){

        //============================================
        // CHECK PRACTICAL STATUS
        //============================================

        if(
            data.status &&
            data.status.toUpperCase() == "OFF"
        ){

            alert(data.message);
            return;

        }


        //============================================
        // GET PAGES
        //============================================

        const examTypePage =
            document.getElementById("examTypePage");

        const practicalPaperPage =
            document.getElementById("practicalPaperPage");


        //============================================
        // HIDE EXAM TYPE PAGE
        //============================================

        if(examTypePage){

            examTypePage.classList.add("hidden");

            examTypePage.style.setProperty(
                "display",
                "none",
                "important"
            );

        }


        //============================================
        // SHOW PRACTICAL PAPER PAGE
        //============================================

        if(practicalPaperPage){

            practicalPaperPage.classList.remove("hidden");

            // IMPORTANT
            // Remove previous display:none
            practicalPaperPage.style.removeProperty(
                "display"
            );

        }


        //============================================
        // LOAD PRACTICAL PAPERS
        //============================================

        const select =
            document.getElementById(
                "practicalPaperSelect"
            );

        if(!select) return;


        select.innerHTML =
            "<option value=''>-- Select Practical Paper --</option>";


        //============================================
        // ADD PRACTICAL PAPERS
        //============================================

        if(
            Array.isArray(practicalPapers)
        ){

            practicalPapers.forEach(function(p){

                const option =
                    document.createElement("option");

                option.value = p;

                option.textContent = p;

                select.appendChild(option);

            });

        }


        //============================================
        // SCROLL TOP
        //============================================

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    })

    .catch(function(error){

        console.error(
            "Practical page error:",
            error
        );

        alert(
            "Unable to load practical examination."
        );

    });

}
//====================================================
// LOAD PAPER WISE LEADERBOARD
//====================================================

function loadLeaderboard(){

    const select =
        document.getElementById(
            "leaderboardPaperSelect"
        );

    if(!select){
        return;
    }


    const paper =
        select.value.trim();


    //------------------------------------------------
    // RESET
    //------------------------------------------------

    const table =
        document.getElementById(
            "leaderboardTableContainer"
        );

    const empty =
        document.getElementById(
            "leaderboardEmpty"
        );

    const loading =
        document.getElementById(
            "leaderboardLoading"
        );

    const body =
        document.getElementById(
            "leaderboardTableBody"
        );


    if(table){
        table.classList.add("hidden");
    }

    if(empty){
        empty.classList.add("hidden");
    }

    if(body){
        body.innerHTML = "";
    }


    //------------------------------------------------
    // PAPER NOT SELECTED
    //------------------------------------------------

    if(paper === ""){

        return;

    }


    //------------------------------------------------
    // SHOW LOADING
    //------------------------------------------------

    if(loading){

        loading.classList.remove(
            "hidden"
        );

    }


    //------------------------------------------------
    // FETCH
    //------------------------------------------------

    fetch(

        SCRIPT_URL +
        "?action=leaderboard" +
        "&paper=" +
        encodeURIComponent(
            paper
        )

    )

    .then(function(res){

        return res.json();

    })

    .then(function(data){

        console.log(
            "LEADERBOARD:",
            data
        );


        //------------------------------------------------
        // HIDE LOADING
        //------------------------------------------------

        if(loading){

            loading.classList.add(
                "hidden"
            );

        }


        //------------------------------------------------
        // ERROR
        //------------------------------------------------

        if(
            data.status !==
            "SUCCESS"
        ){

            alert(
                "Unable to load Leaderboard."
            );

            return;

        }


        //------------------------------------------------
        // NO RESULTS
        //------------------------------------------------

        if(
            !data.results ||
            data.results.length === 0
        ){

            if(empty){

                empty.classList.remove(
                    "hidden"
                );

            }

            return;

        }


        //------------------------------------------------
        // CREATE ROWS
        //------------------------------------------------

        data.results.forEach(
            function(r){

                const tr =
                    document.createElement(
                        "tr"
                    );


                //------------------------------------------------
                // RANK DESIGN
                //------------------------------------------------

                let rankHTML =
                    r.rank;


                if(r.rank === 1){

                    rankHTML =
                        "🥇 1";

                }
                else if(r.rank === 2){

                    rankHTML =
                        "🥈 2";

                }
                else if(r.rank === 3){

                    rankHTML =
                        "🥉 3";

                }


                //------------------------------------------------
                // PERCENTAGE
                //------------------------------------------------

                let percentage =
                    parseFloat(
                        r.percentage
                    );

                if(
                    !isNaN(percentage)
                ){

                    percentage =
                        percentage.toFixed(2) +
                        "%";

                }
                else{

                    percentage =
                        r.percentage ||
                        "0%";

                }


                //------------------------------------------------
                // ROW
                //------------------------------------------------

                tr.innerHTML = `

                    <td class="rank-cell">
                        ${rankHTML}
                    </td>

                    <td class="leader-name">
                        ${escapeLeaderboardHTML(
                            r.studentName
                        )}
                    </td>

                    <td>
                        ${escapeLeaderboardHTML(
                            r.course
                        )}
                    </td>

                    <td class="leader-marks">
                        ${r.totalMarks}
                    </td>

                    <td class="leader-percentage">
                        ${percentage}
                    </td>

                    <td>
                        ${escapeLeaderboardHTML(
                            r.grade
                        )}
                    </td>

                `;


                //------------------------------------------------
                // TOP 3 CLASS
                //------------------------------------------------

                if(r.rank === 1){

                    tr.classList.add(
                        "leaderboard-first"
                    );

                }
                else if(r.rank === 2){

                    tr.classList.add(
                        "leaderboard-second"
                    );

                }
                else if(r.rank === 3){

                    tr.classList.add(
                        "leaderboard-third"
                    );

                }


                body.appendChild(
                    tr
                );

            }
        );


        //------------------------------------------------
        // SHOW TABLE
        //------------------------------------------------

        if(table){

            table.classList.remove(
                "hidden"
            );

        }

    })

    .catch(function(error){

        console.log(
            "Leaderboard Error:",
            error
        );


        if(loading){

            loading.classList.add(
                "hidden"
            );

        }


        if(empty){

            empty.classList.remove(
                "hidden"
            );

            empty.innerHTML =
                "Unable to connect with server.";

        }

    });

}
//====================================================
// SAFE LEADERBOARD HTML
//====================================================

function escapeLeaderboardHTML(value){

    if(
        value === null ||
        value === undefined
    ){

        return "";

    }

    return String(value)

        .replace(
            /&/g,
            "&amp;"
        )

        .replace(
            /</g,
            "&lt;"
        )

        .replace(
            />/g,
            "&gt;"
        )

        .replace(
            /"/g,
            "&quot;"
        )

        .replace(
            /'/g,
            "&#039;"
        );

}
//====================================================
//                    ANALYTICS MODULE
//====================================================


//====================================================
// SHOW ANALYTICS BUTTON
//====================================================

function showAnalyticsButton(){

    const btn =
        document.getElementById("analyticsAccess");

    if(btn){
        btn.style.display = "block";
    }

}


//====================================================
// OPEN ANALYTICS PASSWORD PAGE
//====================================================

function openAnalyticsPassword(){

    // Hide Result List Box
    const resultBox =
        document.querySelector(
            "#studentResultPage .result-list-box"
        );

    if(resultBox){
        resultBox.classList.add("hidden");
    }


    // Show Password Page
    const passwordPage =
        document.getElementById(
            "analyticsPasswordPage"
        );

    if(passwordPage){
        passwordPage.classList.remove("hidden");
    }


    // Clear Password
    const password =
        document.getElementById(
            "analyticsPassword"
        );

    if(password){

        password.value = "";

        setTimeout(function(){

            password.focus();

        },100);

    }

}


//====================================================
// VERIFY ANALYTICS PASSWORD
//====================================================

//====================================================
// VERIFY ANALYTICS PASSWORD
//====================================================

//====================================================
// VERIFY ANALYTICS PASSWORD
// FINAL VERSION
//====================================================

//====================================================
// VERIFY ANALYTICS PASSWORD
// PASSWORD SOURCE : GOOGLE SHEET SETTINGS!B15
//====================================================

function verifyAnalyticsPassword(){

    const passwordBox =
        document.getElementById(
            "analyticsPassword"
        );


    if(!passwordBox){

        console.warn(
            "Analytics password box not found."
        );

        return;

    }


    //================================================
    // GET ENTERED PASSWORD
    //================================================

    const password =
        passwordBox.value.trim();


    if(password === ""){

        alert(
            "Please Enter Admin Password."
        );

        passwordBox.focus();

        return;

    }


    //================================================
    // VERIFY WITH APPS SCRIPT
    // Settings!B15 is checked SERVER-SIDE
    //================================================

    fetch(
        SCRIPT_URL +
        "?action=verifyAdmin" +
        "&code=" +
        encodeURIComponent(password)
    )

    .then(function(res){

        return res.json();

    })

    .then(function(data){

        console.log(
            "ANALYTICS ADMIN VERIFICATION:",
            data
        );


        //================================================
        // SUCCESS
        //================================================

        if(
            data.status === "SUCCESS"
        ){

            //============================================
            // ADMIN MODE ON
            //============================================

            isAdminMode = true;


            //============================================
            // SAVE ADMIN TOKEN
            //============================================

            adminToken =
                data.token || "";


            if(!adminToken){

                alert(
                    "Admin token was not generated."
                );

                return;

            }


            console.log(
                "ANALYTICS ADMIN TOKEN CREATED:",
                adminToken
            );


            //============================================
            // CLEAR PASSWORD
            //============================================

            passwordBox.value = "";


            //============================================
            // HIDE PASSWORD PAGE
            //============================================

            document
                .getElementById(
                    "analyticsPasswordPage"
                )
                ?.classList.add("hidden");


            //============================================
            // HIDE RESULT LIST
            //============================================

            document
                .getElementById(
                    "studentResultPage"
                )
                ?.classList.add("hidden");


            //============================================
            // SHOW ANALYTICS
            //============================================

            document
                .getElementById(
                    "analyticsPage"
                )
                ?.classList.remove("hidden");


            //============================================
            // LOAD ANALYTICS
            //============================================

            loadAnalytics();

            return;

        }


        //================================================
        // INVALID PASSWORD
        //================================================

        if(
            data.status === "INVALID"
        ){

            alert(
                "Invalid Admin Password."
            );

            passwordBox.value = "";

            passwordBox.focus();

            return;

        }


        //================================================
        // CONFIGURATION ERROR
        //================================================

        if(
            data.status === "CONFIG_ERROR"
        ){

            alert(
                "Admin password is not configured in Settings!B15."
            );

            passwordBox.value = "";

            return;

        }


        //================================================
        // OTHER ERROR
        //================================================

        alert(
            data.message ||
            "Admin verification failed."
        );

    })

    .catch(function(error){

        console.error(
            "Analytics Admin Verification Error:",
            error
        );

        alert(
            "Unable to connect with server."
        );

    });

}

//====================================================
// LOAD ANALYTICS
//====================================================

//====================================================
// LOAD ANALYTICS
//====================================================

//====================================================
// LOAD EXAM ANALYTICS
//====================================================
// SOURCE : GOOGLE APPS SCRIPT
// ACTION : examAnalytics
//====================================================

function loadAnalytics(){

    //================================================
    // ADMIN TOKEN CHECK
    //================================================

    if(!adminToken){

        console.warn(
            "Admin token missing."
        );

        alert(
            "Admin verification required."
        );

        return;
    }


    //================================================
    // GET SELECTED PAPER
    //================================================

    const paperSelect =
        document.getElementById(
            "analyticsPaper"
        );


    const selectedPaper =
        paperSelect
            ? paperSelect.value.trim()
            : "";


    //================================================
    // SHOW LOADING
    //================================================

    setAnalyticsLoading();


    //================================================
    // BUILD API URL
    //================================================

    let url =
        SCRIPT_URL +
        "?action=examAnalytics" +
        "&adminToken=" +
        encodeURIComponent(
            adminToken
        );


    //================================================
    // PAPER FILTER
    //================================================

    if(selectedPaper !== ""){

        url +=
            "&paper=" +
            encodeURIComponent(
                selectedPaper
            );

    }


    console.log(
        "Analytics API:",
        url
    );


    //================================================
    // FETCH
    //================================================

    fetch(url)

    .then(function(response){

        if(!response.ok){

            throw new Error(
                "Server Error: " +
                response.status
            );

        }

        return response.json();

    })

    .then(function(data){

        console.log(
            "EXAM ANALYTICS RESPONSE:",
            data
        );


        //================================================
        // UNAUTHORIZED
        //================================================

        if(
            data.status ===
            "UNAUTHORIZED"
        ){

            alert(
                "Admin verification required."
            );

            isAdminMode = false;

            adminToken = "";

            return;
        }


        //================================================
        // API ERROR
        //================================================

        if(
            data.status !==
            "SUCCESS"
        ){

            showAnalyticsError(
                data.message ||
                "Unable to load examination analytics."
            );

            return;
        }


        //================================================
        // PAPER DROPDOWN
        //================================================

        if(
            Array.isArray(
                data.papers
            )
        ){

            const paperData =
                data.papers.map(
                    function(paper){

                        return {
                            paper: paper
                        };

                    }
                );


            populateAnalyticsPapers(
                paperData
            );

        }


        //================================================
        // SUMMARY
        //================================================

        const summary =
            data.summary || {};


        updateAnalyticsCards(

            Number(
                summary.totalStudents
            ) || 0,

            Number(
                summary.pass
            ) || 0,

            Number(
                summary.fail
            ) || 0,

            parseFloat(
                summary.passPercentage
            ) || 0,

            parseFloat(
                summary.averageMarks
            ) || 0,

            Number(
                summary.highestMarks
            ) || 0,

            Number(
                summary.lowestMarks
            ) || 0

        );


        //================================================
        // TOP PERFORMERS
        //================================================

        const topPerformers =
            Array.isArray(
                data.topPerformers
            )
            ?
            data.topPerformers
            :
            [];


        const topData =
            topPerformers.map(
                function(r){

                    return {

                        regNo:
                            r.regNo || "",

                        studentName:
                            r.studentName || "",

                        paper:
                            r.paper || "",

                        marks:
                            Number(
                                r.marks
                            ) || 0,

                        percentage:
                            parseFloat(
                                r.percentage
                            ) || 0,

                        result:
                            r.result || ""

                    };

                }
            );


        renderTopPerformers(
            topData
        );


        //================================================
        // STUDENTS REQUIRING ATTENTION
        //================================================

        const attention =
            Array.isArray(
                data.attention
            )
            ?
            data.attention
            :
            [];


        const attentionData =
            attention.map(
                function(r){

                    return {

                        regNo:
                            r.regNo || "",

                        studentName:
                            r.studentName || "",

                        paper:
                            r.paper || "",

                        marks:
                            Number(
                                r.marks
                            ) || 0,

                        percentage:
                            parseFloat(
                                r.percentage
                            ) || 0,

                        result:
                            r.result || ""

                    };

                }
            );


       renderWeakStudents(
    attentionData
);


        //================================================
        // PAPER COMPARISON
        //================================================

        renderServerPaperComparison(
            Array.isArray(
                data.paperComparison
            )
            ?
            data.paperComparison
            :
            []
        );


        //================================================
        // PERFORMANCE DISTRIBUTION
        //================================================

        renderServerPerformanceDistribution(
            data.distribution || {}
        );
            renderAnalyticsCharts(
                data
            );


        //================================================
        // SELECTED PAPER INFO
        //================================================

        console.log(
            "Selected Paper:",
            data.selectedPaper || "ALL"
        );


        console.log(
            "Analytics Loaded Successfully"
        );

    })

    .catch(function(error){

        console.error(
            "Analytics Error:",
            error
        );

        showAnalyticsError(
            "Unable to connect with server."
        );

    });

}

//====================================================
// POPULATE PAPER DROPDOWN
//====================================================

function populateAnalyticsPapers(
    results
){

    const select =
        document.getElementById(
            "analyticsPaper"
        );


    if(!select){
        return;
    }


    //================================================
    // CURRENT SELECTED VALUE
    //================================================

    const currentValue =
        select.value;


    //================================================
    // GET UNIQUE PAPERS
    //================================================

    const paperSet =
        new Set();


    results.forEach(
        function(r){

            const paper =
                String(
                    r.paperName ||
                    r.paper ||
                    ""
                )
                .trim();


            if(paper !== ""){

                paperSet.add(
                    paper
                );

            }

        }
    );


    //================================================
    // SORT PAPERS
    //================================================

    const papers =
        Array.from(
            paperSet
        ).sort(
            function(a,b){

                return a.localeCompare(
                    b
                );

            }
        );


    //================================================
    // CLEAR OPTIONS
    //================================================

    select.innerHTML =
        `
        <option value="">
            All Papers
        </option>
        `;


    //================================================
    // ADD PAPERS
    //================================================

    papers.forEach(
        function(paper){

            const option =
                document.createElement(
                    "option"
                );


            option.value =
                paper;


            option.textContent =
                paper;


            select.appendChild(
                option
            );

        }
    );


    //================================================
    // RESTORE SELECTION
    //================================================

    if(
        currentValue &&
        papers.includes(
            currentValue
        )
    ){

        select.value =
            currentValue;

    }

}


//====================================================
// CALCULATE ANALYTICS
//====================================================

function calculateAnalytics(
    results,
    allResults
){

    //================================================
    // EMPTY RESULT
    //================================================

    if(
        !Array.isArray(results) ||
        results.length === 0
    ){

        updateAnalyticsCards(
            0,
            0,
            0,
            0,
            0,
            0,
            0
        );


        clearAnalyticsTables();


        return;

    }


    //================================================
    // PREPARE DATA
    //================================================

    const prepared =
        results.map(
            function(r){

                return prepareAnalyticsRecord(
                    r
                );

            }
        );


    //================================================
    // TOTAL STUDENTS
    //================================================

    const total =
        prepared.length;


    //================================================
    // PASS / FAIL
    //================================================

    let pass = 0;

    let fail = 0;


    prepared.forEach(
        function(r){

            if(
                r.result
                    .toLowerCase()
                    .includes("pass")
            ){

                pass++;

            }
            else if(
                r.result
                    .toLowerCase()
                    .includes("fail")
            ){

                fail++;

            }

        }
    );


    //================================================
    // PASS PERCENTAGE
    //================================================

    const passPercent =
        total > 0
        ? (
            pass /
            total *
            100
        )
        : 0;


    //================================================
    // MARKS
    //================================================

    const marks =
        prepared.map(
            function(r){

                return r.marks;

            }
        );


    const totalMarks =
        marks.reduce(
            function(sum,value){

                return sum + value;

            },
            0
        );


    const average =
        total > 0
        ? totalMarks / total
        : 0;


    const highest =
        marks.length > 0
        ? Math.max(...marks)
        : 0;


    const lowest =
        marks.length > 0
        ? Math.min(...marks)
        : 0;


    //================================================
    // UPDATE KPI CARDS
    //================================================

    updateAnalyticsCards(

        total,

        pass,

        fail,

        passPercent,

        average,

        highest,

        lowest

    );


    //================================================
    // TOP PERFORMERS
    //================================================

    renderTopPerformers(
        prepared
    );


    //================================================
    // WEAK STUDENTS
    //================================================

    renderWeakStudents(
        prepared
    );


    //================================================
    // PAPER COMPARISON
    //
    // Use ALL theory results so that
    // comparison remains paper-wise
    //================================================

    renderPaperComparison(
        allResults
    );


    //================================================
    // PERFORMANCE DISTRIBUTION
    //================================================

    renderPerformanceDistribution(
        prepared
    );

}


//====================================================
// PREPARE SINGLE RESULT
//====================================================

function prepareAnalyticsRecord(
    r
){

    const regNo =
        String(
            r.regNo ||
            r.registrationNo ||
            r.reg ||
            ""
        ).trim();


    const studentName =
        String(
            r.studentName ||
            r.name ||
            ""
        ).trim();


    const paper =
        String(
            r.paperName ||
            r.paper ||
            ""
        ).trim();


    //================================================
    // MARKS
    //================================================

    let marks =
        parseFloat(
            r.totalMarks ??
            r.total ??
            r.obtainedMarks ??
            r.correct ??
            0
        );


    if(
        isNaN(marks)
    ){

        marks = 0;

    }


    //================================================
    // PERCENTAGE
    //================================================

    let percentage =
        parseFloat(
            r.percentage ??
            r.percent ??
            0
        );


    if(
        isNaN(percentage)
    ){

        percentage = 0;

    }


    //================================================
    // RESULT
    //================================================

    const result =
        String(
            r.result ||
            r.grade ||
            ""
        ).trim();


    return {

        original: r,

        regNo:
            regNo,

        studentName:
            studentName,

        paper:
            paper,

        marks:
            marks,

        percentage:
            percentage,

        result:
            result

    };

}


//====================================================
// UPDATE KPI CARDS
//====================================================

function updateAnalyticsCards(

    total,
    pass,
    fail,
    passPercent,
    average,
    highest,
    lowest

){

    const totalBox =
        document.getElementById(
            "analyticsTotalStudents"
        );


    const passBox =
        document.getElementById(
            "analyticsPass"
        );


    const failBox =
        document.getElementById(
            "analyticsFail"
        );


    const passPercentBox =
        document.getElementById(
            "analyticsPassPercent"
        );


    const averageBox =
        document.getElementById(
            "analyticsAverage"
        );


    const highestBox =
        document.getElementById(
            "analyticsHighest"
        );


    const lowestBox =
        document.getElementById(
            "analyticsLowest"
        );


    if(totalBox){

        totalBox.textContent =
            total;

    }


    if(passBox){

        passBox.textContent =
            pass;

    }


    if(failBox){

        failBox.textContent =
            fail;

    }


    if(passPercentBox){

        passPercentBox.textContent =
            passPercent.toFixed(1) +
            "%";

    }


    if(averageBox){

        averageBox.textContent =
            average.toFixed(1);

    }


    if(highestBox){

        highestBox.textContent =
            highest;

    }


    if(lowestBox){

        lowestBox.textContent =
            lowest;

    }

}


//====================================================
// TOP PERFORMERS
//====================================================

function renderTopPerformers(
    results
){

    const body =
        document.getElementById(
            "analyticsTopPerformers"
        );


    if(!body){
        return;
    }


    body.innerHTML = "";


    const sorted =
        [...results]
        .sort(
            function(a,b){

                return (
                    b.percentage -
                    a.percentage
                );

            }
        )
        .slice(0,10);


    if(sorted.length === 0){

        body.innerHTML =
            `
            <tr>
                <td
                    colspan="7"
                    style="text-align:center;padding:25px;"
                >
                    No data available
                </td>
            </tr>
            `;

        return;

    }


    sorted.forEach(
        function(r,index){

            const tr =
                document.createElement(
                    "tr"
                );


            tr.innerHTML = `

                <td>
                    <strong>
                        ${index + 1}
                    </strong>
                </td>

                <td>
                    ${escapeAnalyticsHTML(
                        r.regNo
                    )}
                </td>

                <td>
                    <strong>
                        ${escapeAnalyticsHTML(
                            r.studentName
                        )}
                    </strong>
                </td>

                <td>
                    ${escapeAnalyticsHTML(
                        r.paper
                    )}
                </td>

                <td>
                    ${escapeAnalyticsHTML(
                        r.marks
                    )}
                </td>

                <td>
                    ${r.percentage.toFixed(1)}%
                </td>

                <td>
                    <strong>
                        ${escapeAnalyticsHTML(
                            r.result
                        )}
                    </strong>
                </td>

            `;


            body.appendChild(
                tr
            );

        }
    );

}


//====================================================
// WEAK STUDENTS
//====================================================

function renderWeakStudents(
    results
){

    const body =
        document.getElementById(
            "analyticsWeakStudents"
        );


    if(!body){
        return;
    }


    body.innerHTML = "";


    const sorted =
        [...results]
        .sort(
            function(a,b){

                return (
                    a.percentage -
                    b.percentage
                );

            }
        )
        .filter(
            function(r){

                return (
                    r.result
                        .toLowerCase()
                        .includes("fail") ||
                    r.percentage < 40
                );

            }
        )
        .slice(0,10);


    if(sorted.length === 0){

        body.innerHTML =
            `
            <tr>
                <td
                    colspan="6"
                    style="text-align:center;padding:25px;"
                >
                    No students requiring attention
                </td>
            </tr>
            `;

        return;

    }


    sorted.forEach(
        function(r){

            const tr =
                document.createElement(
                    "tr"
                );


            tr.innerHTML = `

                <td>
                    ${escapeAnalyticsHTML(
                        r.regNo
                    )}
                </td>

                <td>
                    <strong>
                        ${escapeAnalyticsHTML(
                            r.studentName
                        )}
                    </strong>
                </td>

                <td>
                    ${escapeAnalyticsHTML(
                        r.paper
                    )}
                </td>

                <td>
                    ${escapeAnalyticsHTML(
                        r.marks
                    )}
                </td>

                <td>
                    ${r.percentage.toFixed(1)}%
                </td>

                <td>
                    <strong>
                        ${escapeAnalyticsHTML(
                            r.result
                        )}
                    </strong>
                </td>

            `;


            body.appendChild(
                tr
            );

        }
    );

}


//====================================================
// PAPER COMPARISON
//====================================================

function renderPaperComparison(
    results
){

    const body =
        document.getElementById(
            "analyticsPaperComparison"
        );


    if(!body){
        return;
    }


    body.innerHTML = "";


    //================================================
    // GROUP PAPERS
    //================================================

    const groups = {};


    results.forEach(
        function(r){

            const record =
                prepareAnalyticsRecord(
                    r
                );


            if(
                !record.paper
            ){
                return;
            }


            const key =
                record.paper
                    .toLowerCase();


            if(
                !groups[key]
            ){

                groups[key] = {

                    paper:
                        record.paper,

                    students: 0,

                    totalPercent: 0,

                    pass: 0,

                    highest: 0

                };

            }


            groups[key].students++;

            groups[key].totalPercent +=
                record.percentage;


            if(
                record.result
                    .toLowerCase()
                    .includes("pass")
            ){

                groups[key].pass++;

            }


            if(
                record.marks >
                groups[key].highest
            ){

                groups[key].highest =
                    record.marks;

            }

        }
    );


    const paperGroups =
        Object.values(
            groups
        );


    if(
        paperGroups.length === 0
    ){

        body.innerHTML =
            `
            <tr>
                <td
                    colspan="5"
                    style="text-align:center;padding:25px;"
                >
                    No paper data available
                </td>
            </tr>
            `;

        return;

    }


    paperGroups
        .sort(
            function(a,b){

                return (
                    b.totalPercent /
                    b.students
                ) -
                (
                    a.totalPercent /
                    a.students
                );

            }
        )
        .forEach(
            function(group){

                const averagePercent =
                    group.students > 0
                    ? group.totalPercent /
                      group.students
                    : 0;


                const passPercent =
                    group.students > 0
                    ? group.pass /
                      group.students *
                      100
                    : 0;


                const tr =
                    document.createElement(
                        "tr"
                    );


                tr.innerHTML = `

                    <td>
                        <strong>
                            ${escapeAnalyticsHTML(
                                group.paper
                            )}
                        </strong>
                    </td>

                    <td>
                        ${group.students}
                    </td>

                    <td>
                        ${averagePercent.toFixed(1)}%
                    </td>

                    <td>
                        ${passPercent.toFixed(1)}%
                    </td>

                    <td>
                        ${group.highest}
                    </td>

                `;


                body.appendChild(
                    tr
                );

            }
        );

}


//====================================================
// PERFORMANCE DISTRIBUTION
//====================================================

function renderPerformanceDistribution(
    results
){

    const box =
        document.getElementById(
            "analyticsDistribution"
        );


    if(!box){
        return;
    }


    box.innerHTML = "";


    const ranges = [

        {
            label:
                "0–39%",
            min:0,
            max:39,
            count:0
        },

        {
            label:
                "40–49%",
            min:40,
            max:49,
            count:0
        },

        {
            label:
                "50–59%",
            min:50,
            max:59,
            count:0
        },

        {
            label:
                "60–69%",
            min:60,
            max:69,
            count:0
        },

        {
            label:
                "70–79%",
            min:70,
            max:79,
            count:0
        },

        {
            label:
                "80–89%",
            min:80,
            max:89,
            count:0
        },

        {
            label:
                "90–100%",
            min:90,
            max:100,
            count:0
        }

    ];


    results.forEach(
        function(r){

            const percentage =
                Number(
                    r.percentage
                );


            ranges.forEach(
                function(range){

                    if(
                        percentage >=
                        range.min &&
                        percentage <=
                        range.max
                    ){

                        range.count++;

                    }

                }
            );

        }
    );


    const total =
        results.length;


    ranges.forEach(
        function(range){

            const percent =
                total > 0
                ? (
                    range.count /
                    total *
                    100
                )
                : 0;


            const item =
                document.createElement(
                    "div"
                );


            item.className =
                "analytics-distribution-item";


            item.innerHTML = `

                <div
                    style="
                        display:flex;
                        justify-content:space-between;
                        align-items:center;
                        margin-bottom:6px;
                    "
                >

                    <strong>
                        ${range.label}
                    </strong>

                    <span>
                        ${range.count}
                        Students
                    </span>

                </div>

                <div
                    style="
                        width:100%;
                        height:10px;
                        background:#e2e8f0;
                        border-radius:20px;
                        overflow:hidden;
                    "
                >

                    <div
                        style="
                            width:${percent}%;
                            height:100%;
                            background:linear-gradient(
                                90deg,
                                #2563eb,
                                #0ea5e9
                            );
                            border-radius:20px;
                            transition:width .4s ease;
                        "
                    ></div>

                </div>

            `;


            box.appendChild(
                item
            );

        }
    );

}


//====================================================
// CLEAR ANALYTICS TABLES
//====================================================

function clearAnalyticsTables(){

    const top =
        document.getElementById(
            "analyticsTopPerformers"
        );


    const weak =
        document.getElementById(
            "analyticsWeakStudents"
        );


    const comparison =
        document.getElementById(
            "analyticsPaperComparison"
        );


    const distribution =
        document.getElementById(
            "analyticsDistribution"
        );


    if(top){

        top.innerHTML =
            `
            <tr>
                <td
                    colspan="7"
                    style="text-align:center;padding:25px;"
                >
                    No data available
                </td>
            </tr>
            `;

    }


    if(weak){

        weak.innerHTML =
            `
            <tr>
                <td
                    colspan="6"
                    style="text-align:center;padding:25px;"
                >
                    No data available
                </td>
            </tr>
            `;

    }


    if(comparison){

        comparison.innerHTML =
            `
            <tr>
                <td
                    colspan="5"
                    style="text-align:center;padding:25px;"
                >
                    No data available
                </td>
            </tr>
            `;

    }


    if(distribution){

        distribution.innerHTML = "";

    }

}


//====================================================
// ANALYTICS LOADING
//====================================================

function setAnalyticsLoading(){

    const top =
        document.getElementById(
            "analyticsTopPerformers"
        );


    const weak =
        document.getElementById(
            "analyticsWeakStudents"
        );


    const comparison =
        document.getElementById(
            "analyticsPaperComparison"
        );


    if(top){

        top.innerHTML =
            `
            <tr>
                <td
                    colspan="7"
                    style="
                        text-align:center;
                        padding:30px;
                    "
                >
                    Loading...
                </td>
            </tr>
            `;

    }


    if(weak){

        weak.innerHTML =
            `
            <tr>
                <td
                    colspan="6"
                    style="
                        text-align:center;
                        padding:30px;
                    "
                >
                    Loading...
                </td>
            </tr>
            `;

    }


    if(comparison){

        comparison.innerHTML =
            `
            <tr>
                <td
                    colspan="5"
                    style="
                        text-align:center;
                        padding:30px;
                    "
                >
                    Loading...
                </td>
            </tr>
            `;

    }

}


//====================================================
// ANALYTICS ERROR
//====================================================

function showAnalyticsError(
    message
){

    const top =
        document.getElementById(
            "analyticsTopPerformers"
        );


    if(top){

        top.innerHTML =
            `
            <tr>
                <td
                    colspan="7"
                    style="
                        text-align:center;
                        padding:30px;
                        color:#dc2626;
                        font-weight:700;
                    "
                >
                    ${escapeAnalyticsHTML(
                        message
                    )}
                </td>
            </tr>
            `;

    }


    clearAnalyticsTables();

}


//====================================================
// BACK TO ADMIN DASHBOARD
//====================================================

//====================================================
// BACK TO ADMIN DASHBOARD
//====================================================

function backToAdminDashboard(){

    //================================================
    // HIDE ANALYTICS
    //================================================

    document
        .getElementById(
            "analyticsPage"
        )
        ?.classList.add("hidden");


    //================================================
    // HIDE ANALYTICS PASSWORD PAGE
    //================================================

    document
        .getElementById(
            "analyticsPasswordPage"
        )
        ?.classList.add("hidden");


    //================================================
    // SHOW STUDENT RESULT PAGE
    //================================================

    document
        .getElementById(
            "studentResultPage"
        )
        ?.classList.remove("hidden");


    //================================================
    // SHOW RESULT LIST BOX
    //================================================

    const resultBox =
        document.querySelector(
            "#studentResultPage .result-list-box"
        );

    if(resultBox){

        resultBox.classList.remove(
            "hidden"
        );

    }


    //================================================
    // HIDE ANALYTICS BUTTON
    // IMPORTANT
    //================================================

    const analyticsBtn =
        document.getElementById(
            "analyticsAccess"
        );

    if(analyticsBtn){

        analyticsBtn.style.display =
            "none";

    }


    //================================================
    // CLEAR ANALYTICS DATA
    //================================================

    clearAnalyticsTables();


    //================================================
    // RESET PAPER FILTER
    //================================================

    const paperSelect =
        document.getElementById(
            "analyticsPaper"
        );

    if(paperSelect){

        paperSelect.value = "";

    }

}


//====================================================
// CLOSE ANALYTICS PASSWORD
//====================================================

function closeAnalyticsPassword(){

    //================================================
    // HIDE PASSWORD PAGE
    //================================================

    document
        .getElementById(
            "analyticsPasswordPage"
        )
        ?.classList.add("hidden");


    //================================================
    // SHOW RESULT PAGE
    //================================================

    document
        .getElementById(
            "studentResultPage"
        )
        ?.classList.remove("hidden");


    //================================================
    // SHOW RESULT BOX
    //================================================

    const resultBox =
        document.querySelector(
            "#studentResultPage .result-list-box"
        );


    if(resultBox){

        resultBox.classList.remove(
            "hidden"
        );

    }


    //================================================
    // SHOW ANALYTICS BUTTON
    //================================================

    const analyticsBtn =
        document.getElementById(
            "analyticsAccess"
        );


    if(analyticsBtn){

        analyticsBtn.style.display =
            "block";

    }

}


//====================================================
// SAFE HTML
//====================================================

function escapeAnalyticsHTML(
    value
){

    if(
        value === null ||
        value === undefined
    ){

        return "";

    }


    return String(value)

        .replace(
            /&/g,
            "&amp;"
        )

        .replace(
            /</g,
            "&lt;"
        )

        .replace(
            />/g,
            "&gt;"
        )

        .replace(
            /"/g,
            "&quot;"
        )

        .replace(
            /'/g,
            "&#039;"
        );

}
//====================================================
// SERVER PAPER COMPARISON
//====================================================

function renderServerPaperComparison(
    results
){

    const body =
        document.getElementById(
            "analyticsPaperComparison"
        );

    if(!body){
        return;
    }


    body.innerHTML = "";


    //================================================
    // EMPTY
    //================================================

    if(
        !Array.isArray(results) ||
        results.length === 0
    ){

        body.innerHTML = `
            <tr>
                <td
                    colspan="5"
                    style="
                        text-align:center;
                        padding:25px;
                    "
                >
                    No paper data available
                </td>
            </tr>
        `;

        return;
    }


    //================================================
    // SORT
    //================================================

    results
        .slice()
        .sort(
            function(a,b){

                return (
                    parseFloat(
                        b.averagePercentage
                    ) || 0
                )
                -
                (
                    parseFloat(
                        a.averagePercentage
                    ) || 0
                );

            }
        )
        .forEach(
            function(r){

                const tr =
                    document.createElement(
                        "tr"
                    );


                tr.innerHTML = `

                    <td>
                        <strong>
                            ${
                                escapeAnalyticsHTML(
                                    r.paper || ""
                                )
                            }
                        </strong>
                    </td>

                    <td>
                        ${
                            Number(
                                r.students
                            ) || 0
                        }
                    </td>

                    <td>
                        ${
                            (
                                parseFloat(
                                    r.averagePercentage
                                ) || 0
                            ).toFixed(1)
                        }%
                    </td>

                    <td>
                        ${
                            (
                                parseFloat(
                                    r.passPercentage
                                ) || 0
                            ).toFixed(1)
                        }%
                    </td>

                    <td>
                        ${
                            Number(
                                r.highest
                            ) || 0
                        }
                    </td>

                `;


                body.appendChild(
                    tr
                );

            }
        );

}
//====================================================
// SERVER PAPER COMPARISON
//====================================================

function renderServerPaperComparison(
    results
){

    const body =
        document.getElementById(
            "analyticsPaperComparison"
        );

    if(!body){
        return;
    }


    body.innerHTML = "";


    //================================================
    // EMPTY
    //================================================

    if(
        !Array.isArray(results) ||
        results.length === 0
    ){

        body.innerHTML = `
            <tr>
                <td
                    colspan="5"
                    style="
                        text-align:center;
                        padding:25px;
                    "
                >
                    No paper data available
                </td>
            </tr>
        `;

        return;
    }


    //================================================
    // SORT
    //================================================

    results
        .slice()
        .sort(
            function(a,b){

                return (
                    parseFloat(
                        b.averagePercentage
                    ) || 0
                )
                -
                (
                    parseFloat(
                        a.averagePercentage
                    ) || 0
                );

            }
        )
        .forEach(
            function(r){

                const tr =
                    document.createElement(
                        "tr"
                    );


                tr.innerHTML = `

                    <td>
                        <strong>
                            ${
                                escapeAnalyticsHTML(
                                    r.paper || ""
                                )
                            }
                        </strong>
                    </td>

                    <td>
                        ${
                            Number(
                                r.students
                            ) || 0
                        }
                    </td>

                    <td>
                        ${
                            (
                                parseFloat(
                                    r.averagePercentage
                                ) || 0
                            ).toFixed(1)
                        }%
                    </td>

                    <td>
                        ${
                            (
                                parseFloat(
                                    r.passPercentage
                                ) || 0
                            ).toFixed(1)
                        }%
                    </td>

                    <td>
                        ${
                            Number(
                                r.highest
                            ) || 0
                        }
                    </td>

                `;


                body.appendChild(
                    tr
                );

            }
        );

}
//====================================================
// SERVER PERFORMANCE DISTRIBUTION
//====================================================

function renderServerPerformanceDistribution(
    distribution
){

    const box =
        document.getElementById(
            "analyticsDistribution"
        );

    if(!box){
        return;
    }


    box.innerHTML = "";


    const ranges = [

        {
            label:"0–39%",
            key:"below40"
        },

        {
            label:"40–49%",
            key:"range40to49"
        },

        {
            label:"50–59%",
            key:"range50to59"
        },

        {
            label:"60–69%",
            key:"range60to69"
        },

        {
            label:"70–79%",
            key:"range70to79"
        },

        {
            label:"80–89%",
            key:"range80to89"
        },

        {
            label:"90–100%",
            key:"range90to100"
        }

    ];


    //================================================
    // TOTAL
    //================================================

    let total = 0;


    ranges.forEach(
        function(range){

            total +=
                Number(
                    distribution[
                        range.key
                    ]
                ) || 0;

        }
    );


    //================================================
    // DISPLAY
    //================================================

    ranges.forEach(
        function(range){

            const count =
                Number(
                    distribution[
                        range.key
                    ]
                ) || 0;


            const percent =
                total > 0
                ?
                (
                    count /
                    total *
                    100
                )
                :
                0;


            const item =
                document.createElement(
                    "div"
                );


            item.className =
                "analytics-distribution-item";


            item.innerHTML = `

                <div
                    style="
                        display:flex;
                        justify-content:space-between;
                        align-items:center;
                        margin-bottom:6px;
                    "
                >

                    <strong>
                        ${range.label}
                    </strong>

                    <span>
                        ${count} Students
                    </span>

                </div>


                <div
                    style="
                        width:100%;
                        height:10px;
                        background:#e2e8f0;
                        border-radius:20px;
                        overflow:hidden;
                    "
                >

                    <div
                        style="
                            width:${percent}%;
                            height:100%;
                            background:linear-gradient(
                                90deg,
                                #2563eb,
                                #0ea5e9
                            );
                            border-radius:20px;
                            transition:width .4s ease;
                        "
                    ></div>

                </div>

            `;


            box.appendChild(
                item
            );

        }
    );

}
//====================================================
// PASS / FAIL CHART
//====================================================

function renderAnalyticsPassFailChart(
    pass,
    fail,
    total
){

    const chart =
        document.getElementById(
            "analyticsPassFailChart"
        );


    const passValue =
        document.getElementById(
            "chartPassValue"
        );


    const failValue =
        document.getElementById(
            "chartFailValue"
        );


    if(!chart){
        return;
    }


    pass =
        Number(pass) || 0;

    fail =
        Number(fail) || 0;

    total =
        Number(total) || 0;


    const passPercent =
        total > 0
        ?
        (pass / total) * 100
        :
        0;


    const passDegrees =
        passPercent * 3.6;


    chart.style.background =
        `
        conic-gradient(
            #16a34a 0deg,
            #16a34a ${passDegrees}deg,
            #dc2626 ${passDegrees}deg,
            #dc2626 360deg
        )
        `;


    chart.innerHTML = `

        <div class="pass-fail-center">

            <strong>
                ${passPercent.toFixed(1)}%
            </strong>

            <span>
                Pass Rate
            </span>

        </div>

    `;


    if(passValue){

        passValue.textContent =
            pass;

    }


    if(failValue){

        failValue.textContent =
            fail;

    }

}


//====================================================
// PAPER PERFORMANCE BAR CHART
//====================================================

function renderAnalyticsPaperChart(
    paperComparison
){

    const chart =
        document.getElementById(
            "analyticsPaperChart"
        );


    if(!chart){
        return;
    }


    chart.innerHTML = "";


    if(
        !Array.isArray(
            paperComparison
        ) ||
        paperComparison.length === 0
    ){

        chart.innerHTML = `

            <div class="chart-loading">

                No paper data available

            </div>

        `;

        return;
    }


    paperComparison
        .slice()
        .sort(
            function(a,b){

                return (

                    (
                        parseFloat(
                            b.averagePercentage
                        ) || 0
                    )

                    -

                    (
                        parseFloat(
                            a.averagePercentage
                        ) || 0
                    )

                );

            }
        )
        .forEach(
            function(paper){

                const average =
                    Math.max(
                        0,
                        Math.min(
                            100,
                            parseFloat(
                                paper.averagePercentage
                            ) || 0
                        )
                    );


                const row =
                    document.createElement(
                        "div"
                    );


                row.className =
                    "paper-chart-row";


                row.innerHTML = `

                    <div
                        class="paper-chart-name"
                        title="${escapeAnalyticsHTML(
                            paper.paper || ""
                        )}"
                    >

                        ${
                            escapeAnalyticsHTML(
                                paper.paper || ""
                            )
                        }

                    </div>


                    <div class="paper-chart-bar">

                        <div
                            class="paper-chart-fill"
                            style="
                                width:${average}%;
                            "
                        ></div>

                    </div>


                    <div
                        class="paper-chart-value"
                    >

                        ${average.toFixed(1)}%

                    </div>

                `;


                chart.appendChild(
                    row
                );

            }
        );

}


//====================================================
// RENDER ANALYTICS CHARTS
//====================================================

function renderAnalyticsCharts(
    data
){

    if(!data){
        return;
    }


    const summary =
        data.summary || {};


    //================================================
    // PASS / FAIL
    //================================================

    renderAnalyticsPassFailChart(

        Number(
            summary.pass
        ) || 0,

        Number(
            summary.fail
        ) || 0,

        Number(
            summary.totalStudents
        ) || 0

    );


    //================================================
    // PAPER PERFORMANCE
    //================================================

    renderAnalyticsPaperChart(

        Array.isArray(
            data.paperComparison
        )
        ?
        data.paperComparison
        :
        []

    );

}
//====================================================
// EXPORT STUDENT RESULT LIST TO EXCEL
//====================================================

function exportResultListExcel(){

    //================================================
    // CHECK XLSX LIBRARY
    //================================================

    if(
        typeof XLSX ===
        "undefined"
    ){

        alert(
            "Excel export library is not loaded."
        );

        return;

    }


    //================================================
    // GET RESULT TABLE
    //================================================

    const table =
        document.querySelector(
            "#studentResultPage .resultTable"
        );


    if(!table){

        alert(
            "Result table not found."
        );

        return;

    }


    //================================================
    // GET HEADER
    //================================================

    const headers = [];


    table
        .querySelectorAll(
            "thead tr th"
        )
        .forEach(
            function(th, index){

                // Last column = Action
                // Excel me nahi chahiye

                if(
                    index <
                    table.querySelectorAll(
                        "thead tr th"
                    ).length - 1
                ){

                    headers.push(
                        th.innerText
                            .replace(
                                /\s+/g,
                                " "
                            )
                            .trim()
                    );

                }

            }
        );


    //================================================
    // GET VISIBLE ROWS
    //================================================

    const data = [];


    table
        .querySelectorAll(
            "tbody tr"
        )
        .forEach(
            function(tr){

                // Search/filter ke baad hidden rows
                // export nahi hongi

                if(
                    tr.style.display ===
                    "none"
                ){

                    return;

                }


                const row = [];


                const cells =
                    tr.querySelectorAll(
                        "td"
                    );


                cells.forEach(
                    function(td, index){

                        // Last column = Action
                        if(
                            index <
                            cells.length - 1
                        ){

                            row.push(
                                td.innerText
                                    .replace(
                                        /\s+/g,
                                        " "
                                    )
                                    .trim()
                            );

                        }

                    }
                );


                if(
                    row.length > 0
                ){

                    data.push(
                        row
                    );

                }

            }
        );


    //================================================
    // NO DATA
    //================================================

    if(
        data.length === 0
    ){

        alert(
            "No result data available to export."
        );

        return;

    }


    //================================================
    // CREATE WORKSHEET DATA
    //================================================

    const worksheetData = [

        headers,

        ...data

    ];


    //================================================
    // CREATE WORKBOOK
    //================================================

    const worksheet =
        XLSX.utils.aoa_to_sheet(
            worksheetData
        );


    const workbook =
        XLSX.utils.book_new();


    XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        "Result List"
    );


    //================================================
    // COLUMN WIDTHS
    //================================================

    worksheet["!cols"] = [

        { wch: 8 },

        { wch: 18 },

        { wch: 16 },

        { wch: 25 },

        { wch: 15 },

        { wch: 12 },

        { wch: 12 },

        { wch: 12 },

        { wch: 12 },

        { wch: 12 },

        { wch: 12 },

        { wch: 15 }

    ];


    //================================================
    // HEADER STYLE
    //================================================
    // SheetJS Community version limited styling,
    // so data remains clean and Excel compatible.


    //================================================
    // FILE NAME
    //================================================

    const today =
        new Date()
            .toISOString()
            .slice(
                0,
                10
            );


    const fileName =
        "IKON_Student_Result_List_" +
        today +
        ".xlsx";


    //================================================
    // DOWNLOAD
    //================================================

    XLSX.writeFile(
        workbook,
        fileName
    );

}
//====================================================
// EXPORT EXCEL WITH ADMIN PASSWORD
//====================================================

function exportResultListExcelWithPassword(){

    //================================================
    // ASK PASSWORD
    //================================================

    const password =
        prompt(
            "Enter Admin Password to Export Excel:"
        );


    // Cancel
    if(password === null){

        return;

    }


    const cleanPassword =
        password.trim();


    // Empty password
    if(cleanPassword === ""){

        alert(
            "Please enter Admin Password."
        );

        return;

    }


    //================================================
    // VERIFY PASSWORD FROM SETTINGS!B15
    //================================================

    fetch(
        SCRIPT_URL +
        "?action=verifyAdmin" +
        "&code=" +
        encodeURIComponent(
            cleanPassword
        )
    )

    .then(function(response){

        if(!response.ok){

            throw new Error(
                "Server Error: " +
                response.status
            );

        }

        return response.json();

    })

    .then(function(data){

        console.log(
            "EXPORT ADMIN VERIFICATION:",
            data
        );


        //================================================
        // PASSWORD CORRECT
        //================================================

        if(
            data.status === "SUCCESS"
        ){

            // Save token if returned
            if(data.token){

                adminToken =
                    data.token;

                isAdminMode = true;

            }


            // Download Excel
            exportResultListExcel();

            return;

        }


        //================================================
        // WRONG PASSWORD
        //================================================

        if(
            data.status === "INVALID"
        ){

            alert(
                "Invalid Admin Password."
            );

            return;

        }


        //================================================
        // SETTINGS ERROR
        //================================================

        if(
            data.status ===
            "CONFIG_ERROR"
        ){

            alert(
                "Admin password is not configured in Settings!B15."
            );

            return;

        }


        alert(
            data.message ||
            "Admin verification failed."
        );

    })

    .catch(function(error){

        console.error(
            "Excel Export Verification Error:",
            error
        );

        alert(
            "Unable to verify Admin Password."
        );

    });

}
//====================================================
// VERIFY PRACTICAL STUDENT
//====================================================

//====================================================
// VERIFY PRACTICAL STUDENT
// REG NO + NAME + STUDENT ID + VERIFICATION CODE
//====================================================

function verifyPracticalStudent(){

    const idBox =
        document.getElementById(
            "practicalStudentIdInput"
        );

    const codeBox =
        document.getElementById(
            "practicalVerificationCodeInput"
        );

    const verifyBtn =
        document.getElementById(
            "verifyPracticalBtn"
        );


    if(
        !idBox ||
        !codeBox
    ){

        alert(
            "Verification fields not found."
        );

        return;

    }


    const enteredStudentId =
        idBox.value
            .trim()
            .toUpperCase();


    const enteredCode =
        codeBox.value
            .trim()
            .toUpperCase();


    //================================================
    // VALIDATION
    //================================================

    if(
        enteredStudentId === "" ||
        enteredCode === ""
    ){

        alert(
            "Please enter Student ID and Verification Code."
        );

        return;

    }


    if(verifyBtn){

        verifyBtn.disabled =
            true;

        verifyBtn.innerHTML =
            "Verifying...";

    }


    //================================================
    // VERIFY FROM APPS SCRIPT
    //================================================

    fetch(

        SCRIPT_URL +
        "?action=verifyExamStudent" +

        "&regNo=" +
        encodeURIComponent(
            regNo
        ) +

        "&name=" +
        encodeURIComponent(
            studentName
        ) +

        "&studentId=" +
        encodeURIComponent(
            enteredStudentId
        ) +

        "&verificationCode=" +
        encodeURIComponent(
            enteredCode
        )

    )

    .then(function(response){

        if(!response.ok){

            throw new Error(
                "Server Error"
            );

        }

        return response.json();

    })

    .then(function(data){

        console.log(
            "PRACTICAL VERIFICATION:",
            data
        );


        //================================================
        // VALID
        //================================================

        if(
            data.status ===
            "VALID"
        ){

            studentId =
                data.studentId ||
                enteredStudentId;


            verificationCode =
                enteredCode;


            // Hide verification
            document
                .getElementById(
                    "practicalVerificationPage"
                )
                ?.classList.add(
                    "hidden"
                );


            // Show practical page
            document
                .getElementById(
                    "practicalPage"
                )
                ?.classList.remove(
                    "hidden"
                );


            // Show instructions
            document
                .getElementById(
                    "practicalInstructionPage"
                )
                ?.classList.remove(
                    "hidden"
                );


            // Hide questions
            document
                .getElementById(
                    "practicalQuestionArea"
                )
                ?.classList.add(
                    "hidden"
                );


            // Reset instruction checkbox
            const check =
                document.getElementById(
                    "practicalInstructionCheck"
                );


            if(check){

                check.checked =
                    false;

            }


            // Disable start button
            const startBtn =
                document.getElementById(
                    "startPracticalBtn"
                );


            if(startBtn){

                startBtn.disabled =
                    true;

            }


            // Stop timer before actual exam start
            stopPracticalTimer();


            // Fill student details
            const nameBox =
                document.getElementById(
                    "prStudentName"
                );

            const regBox =
                document.getElementById(
                    "prRegNo"
                );

            const courseBox =
                document.getElementById(
                    "prCourse"
                );

            const paperBox =
                document.getElementById(
                    "prPaper"
                );


            if(nameBox){

                nameBox.textContent =
                    studentName;

            }


            if(regBox){

                regBox.textContent =
                    regNo;

            }


            if(courseBox){

                courseBox.textContent =
                    courseName;

            }


            if(paperBox){

                paperBox.textContent =
                    paperName;

            }


            return;

        }


        //================================================
        // INVALID
        //================================================

        alert(
            "Invalid Student ID or Verification Code."
        );


        idBox.value = "";

        codeBox.value = "";

        idBox.focus();

    })

    .catch(function(error){

        console.error(
            "Practical Verification Error:",
            error
        );


        alert(
            "Unable to verify Student details."
        );

    })

    .finally(function(){

        if(verifyBtn){

            verifyBtn.disabled =
                false;

            verifyBtn.innerHTML =
                "Verify & Continue";

        }

    });

}
//====================================================
// HALL TICKET MODULE
//====================================================


//====================================================
// OPEN HALL TICKET VERIFY PAGE
//====================================================

//====================================================
// OPEN HALL TICKET VERIFY PAGE
// DIRECTLY FROM LOGIN PAGE
//====================================================

function openHallTicketVerifyPage(){

    //================================================
    // HIDE LOGIN PAGE
    //================================================

    document
        .getElementById("loginPage")
        ?.classList.add("hidden");


    //================================================
    // HIDE HALL TICKET PAGE
    //================================================

    document
        .getElementById("hallTicketPage")
        ?.classList.add("hidden");


    //================================================
    // SHOW HALL TICKET VERIFY PAGE
    //================================================

    document
        .getElementById("hallTicketVerifyPage")
        ?.classList.remove("hidden");


    //================================================
    // CLEAR REGISTRATION NUMBER
    //================================================

    const regBox =
        document.getElementById(
            "hallTicketRegNo"
        );


    if(regBox){

        regBox.value = "";

        setTimeout(function(){

            regBox.focus();

        }, 100);

    }


    //================================================
    // SCROLL TOP
    //================================================

    window.scrollTo({

        top: 0,

        behavior: "smooth"

    });

}


//====================================================
// VERIFY HALL TICKET
// REG NO → THEORY PAPER LIST
//====================================================

function verifyHallTicket(){

    const regBox =
        document.getElementById(
            "hallTicketRegNo"
        );

    if(!regBox){

        alert(
            "Registration Number field not found."
        );

        return;
    }


    //================================================
    // REGISTRATION NUMBER
    //================================================

    const enteredRegNo =
        regBox.value
            .trim()
            .toUpperCase();


    if(enteredRegNo === ""){

        alert(
            "Please Enter Registration Number."
        );

        regBox.focus();

        return;
    }


    //================================================
    // VERIFY BUTTON
    //================================================

    const verifyBtn =
        document.getElementById(
            "hallTicketVerifyBtn"
        );


    if(verifyBtn){

        verifyBtn.disabled = true;

        verifyBtn.innerHTML =
            "Verifying...";

    }


    //================================================
    // API
    //================================================

    const url =
        SCRIPT_URL +
        "?action=hallTicket" +
        "&regNo=" +
        encodeURIComponent(
            enteredRegNo
        );


    console.log(
        "Hall Ticket Verify:",
        url
    );


    fetch(url)

    .then(function(response){

        if(!response.ok){

            throw new Error(
                "Server Error: " +
                response.status
            );

        }

        return response.json();

    })


    .then(function(data){

        console.log(
            "Hall Ticket Response:",
            data
        );


        //================================================
        // THEORY PAPER LIST
        //================================================

        if(
            data.status ===
            "PAPERS"
        ){

            showHallTicketPapers(
                data.papers || []
            );

            return;
        }


        //================================================
        // NOT FOUND
        //================================================

        if(
            data.status ===
            "NOT_FOUND"
        ){

            alert(
                "Registration Number not found."
            );

            regBox.value = "";

            regBox.focus();

            return;
        }


        //================================================
        // ERROR
        //================================================

        alert(
            data.message ||
            "Unable to load Hall Ticket."
        );

    })


    .catch(function(error){

        console.error(
            "Hall Ticket Error:",
            error
        );

        alert(
            "Unable to connect with server."
        );

    })


   .finally(function(){

    if(verifyBtn){

        verifyBtn.disabled = false;

        // Paper list successfully aa gayi hai
        // to button Continue hi rahega

        const paperBox =
            document.getElementById(
                "hallTicketPaperBox"
            );

        if(
            paperBox &&
            !paperBox.classList.contains("hidden")
        ){

            verifyBtn.innerHTML =
                "Continue";

        }else{

            verifyBtn.innerHTML =
                "Verify & Continue";

        }

    }

});
}
//====================================================
// SHOW THEORY PAPER DROPDOWN
// PAPERS COME FROM COLUMN C
//====================================================

function showHallTicketPapers(
    papers
){
    const paperBox =
        document.getElementById(
            "hallTicketPaperBox"
        );


    const paperSelect =
        document.getElementById(
            "hallTicketPaperSelect"
        );


    const verifyBtn =
        document.getElementById(
            "hallTicketVerifyBtn"
        );


    if(
        !paperBox ||
        !paperSelect
    ){

        console.error(
            "Hall Ticket paper selection elements not found."
        );

        return;
    }
    //================================================
    // CLEAR OLD OPTIONS
    //================================================

    paperSelect.innerHTML = "";


    //================================================
    // DEFAULT OPTION
    //================================================

    const defaultOption =
        document.createElement(
            "option"
        );


    defaultOption.value = "";

    defaultOption.textContent =
        "-- Select Theory Paper --";


    paperSelect.appendChild(
        defaultOption
    );


    //================================================
    // ADD THEORY PAPERS
    //================================================

    papers.forEach(
        function(paper){

            const option =
                document.createElement(
                    "option"
                );


            option.value =
                paper;

            option.textContent =
                paper;


            paperSelect.appendChild(
                option
            );

        }
    );


    //================================================
    // SHOW DROPDOWN
    //================================================

    paperBox.classList.remove(
        "hidden"
    );


    //================================================
    // CHANGE BUTTON
    //================================================

  if(verifyBtn){

    verifyBtn.innerHTML =
        "Select Paper";

    verifyBtn.disabled =
        false;

}

    //================================================
    // FOCUS DROPDOWN
    //================================================

    paperSelect.focus();

}
//====================================================
// LOAD SELECTED THEORY PAPER HALL TICKET
// NORMAL FLOW + EXAM FORM PDF DOWNLOAD
//====================================================

function loadSelectedHallTicket(
    fromExamForm = false,
    regNoOverride = "",
    paperOverride = ""
) {

    const regBox =
        document.getElementById("hallTicketRegNo");

    const paperSelect =
        document.getElementById("hallTicketPaperSelect");

    const continueBtn =
        document.getElementById("hallTicketVerifyBtn");

    // Registration Number
    const regNo = String(
        fromExamForm
            ? regNoOverride
            : (regBox ? regBox.value : "")
    ).trim().toUpperCase();

    // Selected Paper
    const selectedPaper = String(
        fromExamForm
            ? paperOverride
            : (paperSelect ? paperSelect.value : "")
    ).trim();

    if (!regNo) {
        alert("Please enter Registration Number.");
        return;
    }

    if (!selectedPaper) {
        alert("Please select Theory Paper.");
        return;
    }

    if (!fromExamForm && continueBtn) {
        continueBtn.disabled = true;
        continueBtn.innerHTML = "Loading...";
    }

    const hallTicketPage =
        document.getElementById("hallTicketPage");

    const wasHidden =
        hallTicketPage
            ? hallTicketPage.classList.contains("hidden")
            : true;

    const url =
        SCRIPT_URL +
        "?action=hallTicket" +
        "&regNo=" + encodeURIComponent(regNo) +
        "&paper=" + encodeURIComponent(selectedPaper);

    console.log("Hall Ticket API:", url);

    fetch(url)

        .then(function(response) {
            if (!response.ok) {
                throw new Error("Server Error: " + response.status);
            }
            return response.json();
        })

        .then(async function(data) {

            console.log("Selected Hall Ticket:", data);

            if (data.status !== "SUCCESS") {
                throw new Error(
                    data.message || "Selected paper Hall Ticket not found."
                );
            }

            // Fill ORIGINAL existing Hall Ticket design
            populateHallTicket(data);

            paperName = data.theoryPaper || selectedPaper;

            if (!hallTicketPage) {
                throw new Error("Hall Ticket page not found.");
            }

            // Show original design for rendering/PDF capture
            hallTicketPage.classList.remove("hidden");

            if (fromExamForm) {

                // Wait for original design to render
                await new Promise(function(resolve) {
                    requestAnimationFrame(function() {
                        requestAnimationFrame(resolve);
                    });
                });

                if (typeof downloadHallTicketPDF !== "function") {
                    throw new Error("Existing Hall Ticket PDF function not found.");
                }

                // Use existing Hall Ticket PDF generator
                await downloadHallTicketPDF();

                // Restore page visibility
                if (wasHidden) {
                    hallTicketPage.classList.add("hidden");
                }

                return;
            }

            // Normal Hall Ticket flow
            document
                .getElementById("hallTicketVerifyPage")
                ?.classList.add("hidden");

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });
        })

        .catch(function(error) {

            console.error("Hall Ticket Error:", error);

            alert(
                error.message ||
                "Unable to load Hall Ticket."
            );

            if (fromExamForm && hallTicketPage && wasHidden) {
                hallTicketPage.classList.add("hidden");
            }
        })

        .finally(function() {

            if (!fromExamForm && continueBtn) {
                continueBtn.disabled = false;
                continueBtn.innerHTML = "Continue";
            }
        });
}
//====================================================
// POPULATE HALL TICKET
//====================================================

function populateHallTicket(data){

    //================================================
    // COMMON DATA
    //================================================

    const hallRegNo =
        data.regNo || "";

    const hallName =
        data.name || "";

    const practicalPaper =
    data.practicalPaper || "";

const vivaPaper =
    data.vivaPaper || "";

const theoryPaper =
    data.theoryPaper || "";
    const hallCourse =
        data.courseName || "";

    const hallVerifyCode =
        data.verifyCode || "";


    //================================================
    // EXAM DATE
    //
    // Sheet1 Column N
    // Apps Script sends as data.examDate
    //================================================

    const examDate =
        data.examDate || "";


    let examTitle =
        "EXAM";


    if(examDate !== ""){

        examTitle =
            "EXAM " +
            examDate;

    }


    //================================================
    // PRACTICAL CARD
    //
    // Date = J
    // Time = K
    //================================================

    setHallText(
        "practicalExamTitle",
        examTitle
    );


    setHallText(
        "practicalHallRegNo",
        hallRegNo
    );


    setHallText(
        "practicalHallName",
        hallName
    );


    setHallText(
        "practicalHallPackage",
         practicalPaper
    );


    setHallText(
        "practicalHallCourse",
        hallCourse
    );


    setHallText(
        "practicalHallDate",
        data.practicalDate || ""
    );


    setHallText(
        "practicalHallTime",
        data.practicalTime || ""
    );


    setHallText(
        "practicalHallVerifyCode",
        hallVerifyCode
    );


    //================================================
    // VIVA CARD
    //
    // Date = J
    // Time = K
    //
    // Same Practical Date & Time
    //================================================

    setHallText(
        "vivaExamTitle",
        examTitle
    );


    setHallText(
        "vivaHallRegNo",
        hallRegNo
    );


    setHallText(
        "vivaHallName",
        hallName
    );


    setHallText(
        "vivaHallPackage",
         vivaPaper
    );


    setHallText(
        "vivaHallCourse",
        hallCourse
    );


    setHallText(
        "vivaHallDate",
        data.practicalDate || ""
    );


    setHallText(
        "vivaHallTime",
        data.practicalTime || ""
    );


    setHallText(
        "vivaHallVerifyCode",
        hallVerifyCode
    );


    //================================================
    // THEORY CARD
    //
    // Date = L
    // Time = M
    //================================================

    setHallText(
        "theoryExamTitle",
        examTitle
    );


    setHallText(
        "theoryHallRegNo",
        hallRegNo
    );


    setHallText(
        "theoryHallName",
        hallName
    );


    setHallText(
        "theoryHallPackage",
           theoryPaper
    );


    setHallText(
        "theoryHallCourse",
        hallCourse
    );


    setHallText(
        "theoryHallDate",
        data.theoryDate || ""
    );


    setHallText(
        "theoryHallTime",
        data.theoryTime || ""
    );


    setHallText(
        "theoryHallVerifyCode",
        hallVerifyCode
    );


    //================================================
    // LOAD PHOTO
    //
    // Root/Main folder
    //
    // Example:
    // 0226I19097.jpeg
    //================================================

    loadHallTicketPhotos(
        hallRegNo
    );

}


//====================================================
// SAFE TEXT SETTER
//====================================================

function setHallText(
    id,
    value
){

    const element =
        document.getElementById(id);


    if(!element){

        console.warn(
            "Hall Ticket element not found:",
            id
        );

        return;

    }


    element.textContent =
        value == null
            ? ""
            : String(value);

}


//====================================================
// LOAD HALL TICKET PHOTO
//====================================================

function loadHallTicketPhotos(
    registrationNumber
){

    if(!registrationNumber){

        return;

    }


    //================================================
    // ROOT FOLDER PHOTO
    //================================================

    const photoFile =
        String(
            registrationNumber
        ).trim() +
        ".jpeg";


    console.log(
        "Hall Ticket Photo:",
        photoFile
    );


    //================================================
    // PRACTICAL PHOTO
    //================================================

    const practicalPhoto =
        document.getElementById(
            "practicalHallPhoto"
        );


    if(practicalPhoto){

        practicalPhoto.src =
            photoFile;


        practicalPhoto.onerror =
            function(){

                console.warn(
                    "Practical photo not found:",
                    photoFile
                );

                this.src =
                    "no-photo.jpeg";

            };

    }


    //================================================
    // VIVA PHOTO
    //================================================

    const vivaPhoto =
        document.getElementById(
            "vivaHallPhoto"
        );


    if(vivaPhoto){

        vivaPhoto.src =
            photoFile;


        vivaPhoto.onerror =
            function(){

                console.warn(
                    "Viva photo not found:",
                    photoFile
                );

                this.src =
                    "no-photo.jpeg";

            };

    }


    //================================================
    // THEORY PHOTO
    //================================================

    const theoryPhoto =
        document.getElementById(
            "theoryHallPhoto"
        );


    if(theoryPhoto){

        theoryPhoto.src =
            photoFile;


        theoryPhoto.onerror =
            function(){

                console.warn(
                    "Theory photo not found:",
                    photoFile
                );

                this.src =
                    "no-photo.jpeg";

            };

    }

}


//====================================================
// BACK TO LOGIN
//====================================================

function backToLoginFromHallTicket(){

    document
        .getElementById(
            "hallTicketVerifyPage"
        )
        ?.classList.add(
            "hidden"
        );


    document
        .getElementById(
            "hallTicketPage"
        )
        ?.classList.add(
            "hidden"
        );


    document
        .getElementById(
            "loginPage"
        )
        ?.classList.remove(
            "hidden"
        );


    const regBox =
        document.getElementById(
            "hallTicketRegNo"
        );


    if(regBox){

        regBox.value = "";

    }


    window.scrollTo({

        top: 0,

        behavior: "smooth"

    });

}


//====================================================
// BACK TO HALL TICKET VERIFY PAGE
//====================================================

function backToHallTicketVerify(){

    document
        .getElementById(
            "hallTicketPage"
        )
        ?.classList.add(
            "hidden"
        );


    document
        .getElementById(
            "hallTicketVerifyPage"
        )
        ?.classList.remove(
            "hidden"
        );


    const regBox =
        document.getElementById(
            "hallTicketRegNo"
        );


    if(regBox){

        regBox.value = "";

        setTimeout(function(){

            regBox.focus();

        },100);

    }


    window.scrollTo({

        top: 0,

        behavior: "smooth"

    });

}

//====================================================
// DOWNLOAD HALL TICKET PDF
// FINAL FIXED VERSION
//
// PHOTO        = RIGHT SIDE
// CENTRE CODE  = PHOTO KE JUST ABOVE
// EXAM TITLE   = BLUE BANNER EXACT CENTER
// DETAILS      = SAME POSITION / SAME DATA
// PDF ONLY FIX
//====================================================

//====================================================
// DOWNLOAD HALL TICKET PDF
// FINAL FIXED VERSION
//
// PHOTO        = RIGHT SIDE
// CENTRE CODE  = PHOTO KE JUST ABOVE
// EXAM TITLE   = BLUE BANNER EXACT CENTER
// DETAILS      = SAME POSITION / SAME DATA
// PDF ONLY FIX
//====================================================

async function downloadHallTicketPDF(){

    //================================================
    // FIND HALL TICKET
    //================================================

    const hallTicketA4 =
        document.querySelector(
            "#hallTicketPage .hallTicketA4"
        );


    if(!hallTicketA4){

        alert(
            "Hall Ticket not found."
        );

        return;
    }


    //================================================
    // CHECK HTML2CANVAS
    //================================================

    if(
        typeof html2canvas ===
        "undefined"
    ){

        alert(
            "PDF library is not loaded."
        );

        return;
    }


    //================================================
    // CHECK JSPDF
    //================================================

    if(
        !window.jspdf ||
        !window.jspdf.jsPDF
    ){

        alert(
            "PDF generator is not loaded."
        );

        return;
    }


    //================================================
    // DOWNLOAD BUTTON
    //================================================

    const downloadBtn =
        document.querySelector(
            "#hallTicketPage .hallTicketActions button:last-child"
        );


    try{

        //================================================
        // BUTTON LOADING
        //================================================

        if(downloadBtn){

            downloadBtn.disabled =
                true;

            downloadBtn.innerHTML =
                "Generating PDF...";

        }


        //================================================
        // WAIT FOR FONTS
        //================================================

        if(document.fonts){

            await document.fonts.ready;

        }


        //================================================
        // WAIT FOR IMAGES
        //================================================

        const images =
            hallTicketA4.querySelectorAll(
                "img"
            );


        await Promise.all(

            Array.from(
                images
            ).map(
                function(img){

                    return new Promise(
                        function(resolve){

                            if(
                                img.complete &&
                                img.naturalWidth > 0
                            ){

                                resolve();

                            }
                            else{

                                img.onload =
                                    resolve;

                                img.onerror =
                                    resolve;

                            }

                        }
                    );

                }
            )

        );


        //================================================
        // WAIT FOR FINAL BROWSER RENDER
        //================================================

        await new Promise(
            function(resolve){

                requestAnimationFrame(
                    function(){

                        requestAnimationFrame(
                            function(){

                                resolve();

                            }
                        );

                    }
                );

            }
        );


        //================================================
        // CREATE PDF CANVAS
        //================================================

        const canvas =
            await html2canvas(

                hallTicketA4,

                {

                    scale:3,

                    useCORS:true,

                    allowTaint:true,

                    backgroundColor:
                        "#ffffff",

                    imageTimeout:0,

                    logging:false,

                    scrollX:0,

                    scrollY:0,


                    //========================================
                    // PDF CLONE ONLY
                    //========================================

                    onclone:
                        function(
                            clonedDocument
                        ){

                            const page =
                                clonedDocument.querySelector(
                                    "#hallTicketPage"
                                );


                            if(!page){

                                return;

                            }


                            //================================
                            // HIDE ACTION BUTTONS
                            //================================

                            page
                                .querySelectorAll(
                                    ".hallTicketActions"
                                )
                                .forEach(
                                    function(el){

                                        el.style.setProperty(
                                            "display",
                                            "none",
                                            "important"
                                        );

                                    }
                                );


                            //================================
                            // A4 CONTAINER
                            //================================

                            const a4 =
                                page.querySelector(
                                    ".hallTicketA4"
                                );


                            if(a4){

                                a4.style.setProperty(
                                    "width",
                                    "202mm",
                                    "important"
                                );

                                a4.style.setProperty(
                                    "height",
                                    "273mm",
                                    "important"
                                );

                                a4.style.setProperty(
                                    "min-height",
                                    "273mm",
                                    "important"
                                );

                                a4.style.setProperty(
                                    "max-height",
                                    "273mm",
                                    "important"
                                );

                                a4.style.setProperty(
                                    "margin",
                                    "0 auto",
                                    "important"
                                );

                                a4.style.setProperty(
                                    "padding",
                                    "0",
                                    "important"
                                );

                                a4.style.setProperty(
                                    "box-sizing",
                                    "border-box",
                                    "important"
                                );

                                a4.style.setProperty(
                                    "gap",
                                    "3mm",
                                    "important"
                                );

                                a4.style.setProperty(
                                    "overflow",
                                    "hidden",
                                    "important"
                                );

                            }


                            //================================
                            // EACH HALL CARD
                            //================================

                            page
                                .querySelectorAll(
                                    ".hallCard"
                                )
                                .forEach(
                                    function(card){

                                        card.style.setProperty(
                                            "width",
                                            "202mm",
                                            "important"
                                        );

                                        card.style.setProperty(
                                            "height",
                                            "87mm",
                                            "important"
                                        );

                                        card.style.setProperty(
                                            "min-height",
                                            "87mm",
                                            "important"
                                        );

                                        card.style.setProperty(
                                            "max-height",
                                            "87mm",
                                            "important"
                                        );

                                        card.style.setProperty(
                                            "flex",
                                            "0 0 87mm",
                                            "important"
                                        );

                                        card.style.setProperty(
                                            "padding",
                                            "3mm",
                                            "important"
                                        );

                                        card.style.setProperty(
                                            "box-sizing",
                                            "border-box",
                                            "important"
                                        );

                                        card.style.setProperty(
                                            "position",
                                            "relative",
                                            "important"
                                        );

                                        card.style.setProperty(
                                            "overflow",
                                            "hidden",
                                            "important"
                                        );

                                        card.style.setProperty(
                                            "transform",
                                            "none",
                                            "important"
                                        );

                                    }
                                );
//================================================
// PDF ONLY
// FINAL CUT LINE + SCISSOR
// EXACT CENTER OF EXISTING GAP
//================================================

if(a4){
      a4.classList.add("pdf-cutline-render");

    // A4 MUST BE POSITIONED
    a4.style.setProperty(
        "position",
        "relative",
        "important"
    );

    const cards =
        Array.from(
            a4.querySelectorAll(".hallCard")
        );

    cards.forEach(
        function(card,index){

            // Last card ke neeche line nahi
            if(index >= cards.length - 1){
                return;
            }

            const nextCard =
                cards[index + 1];

            //========================================
            // EXISTING GAP
            //========================================

            const cardBottom =
                card.offsetTop +
                card.offsetHeight;

            const gap =
                nextCard.offsetTop -
                cardBottom;

            //========================================
            // GAP KA EXACT CENTER
            //========================================

            const lineTop =
                cardBottom +
                (gap / 2);

            //========================================
            // CUT LINE
            //========================================

            const cutLine =
                clonedDocument.createElement("div");

            cutLine.style.position =
                "absolute";

            cutLine.style.left =
                "4mm";

            cutLine.style.right =
                "4mm";

            cutLine.style.top =
                lineTop + "px";

            cutLine.style.height =
                "0px";

            cutLine.style.borderTop =
                "2px dashed #64748b";

            cutLine.style.boxSizing =
                "border-box";

            cutLine.style.zIndex =
                "999999";

            cutLine.style.pointerEvents =
                "none";

            //========================================
            // SCISSOR
            //========================================

            const scissors =
                clonedDocument.createElement("span");

            scissors.textContent =
                "✂";

            scissors.style.position =
                "absolute";

            scissors.style.left =
                "50%";

            scissors.style.top =
                "0";

          scissors.style.transform =
    "translate(-50%, -71%)";

            scissors.style.background =
                "transparent";

            scissors.style.padding =
                "0 3mm";

            scissors.style.color =
                "#475569";

            scissors.style.fontFamily =
                "Arial, sans-serif";

            scissors.style.fontSize =
                "10px";

            scissors.style.fontWeight =
                "900";

            scissors.style.lineHeight =
                "1";

            scissors.style.whiteSpace =
                "nowrap";

            scissors.style.zIndex =
                "1000000";

            //========================================
            // ADD SCISSOR
            //========================================

            cutLine.appendChild(
                scissors
            );

            //========================================
            // ADD LINE TO A4
            //========================================

            a4.appendChild(
                cutLine
            );

        }
    );

}
                            //================================
                            // BLUE HEADER
                            //================================

                            page
                                .querySelectorAll(
                                    ".hallCardHeader"
                                )
                                .forEach(
                                    function(header){

                                        header.style.setProperty(
                                            "position",
                                            "relative",
                                            "important"
                                        );

                                        header.style.setProperty(
                                            "width",
                                            "100%",
                                            "important"
                                        );

                                        header.style.setProperty(
                                            "height",
                                            "15mm",
                                            "important"
                                        );

                                        header.style.setProperty(
                                            "min-height",
                                            "15mm",
                                            "important"
                                        );

                                        header.style.setProperty(
                                            "max-height",
                                            "15mm",
                                            "important"
                                        );

                                        header.style.setProperty(
                                            "overflow",
                                            "visible",
                                            "important"
                                        );

                                    }
                                );


                            //================================
                            // EXAM TITLE
                            //
                            // IMPORTANT:
                            // hallExamHeader HTML me
                            // hallCardHeader ke bahar hai.
                            //
                            // Isliye PDF clone me
                            // hallCard ke relative exact
                            // blue banner position par rakhenge.
                            //================================

                            page
                                .querySelectorAll(
                                    ".hallExamHeader"
                                )
                                .forEach(
                                    function(examHeader){

                                        examHeader.style.setProperty(
                                            "position",
                                            "absolute",
                                            "important"
                                        );

                                        // Card ke andar
                                        // blue banner ka start

                                        examHeader.style.setProperty(
                                            "top",
                                            "3mm",
                                            "important"
                                        );

                                        examHeader.style.setProperty(
                                            "left",
                                            "3mm",
                                            "important"
                                        );

                                        examHeader.style.setProperty(
                                            "right",
                                            "3mm",
                                            "important"
                                        );

                                        examHeader.style.setProperty(
                                            "width",
                                            "auto",
                                            "important"
                                        );

                                        examHeader.style.setProperty(
                                            "height",
                                            "15mm",
                                            "important"
                                        );

                                        examHeader.style.setProperty(
                                            "min-height",
                                            "15mm",
                                            "important"
                                        );

                                        examHeader.style.setProperty(
                                            "max-height",
                                            "15mm",
                                            "important"
                                        );

                                        examHeader.style.setProperty(
                                            "margin",
                                            "0",
                                            "important"
                                        );

                                        examHeader.style.setProperty(
                                            "padding",
                                            "0",
                                            "important"
                                        );

                                        examHeader.style.setProperty(
                                            "display",
                                            "flex",
                                            "important"
                                        );

                                        examHeader.style.setProperty(
                                            "align-items",
                                            "center",
                                            "important"
                                        );

                                        examHeader.style.setProperty(
                                            "justify-content",
                                            "center",
                                            "important"
                                        );

                                        examHeader.style.setProperty(
                                            "transform",
                                            "none",
                                            "important"
                                        );

                                        examHeader.style.setProperty(
                                            "z-index",
                                            "1000",
                                            "important"
                                        );

                                        examHeader.style.setProperty(
                                            "pointer-events",
                                            "none",
                                            "important"
                                        );

                                    }
                                );


                            //================================
                            // EXAM TITLE INNER
                            //================================

                            page
                                .querySelectorAll(
                                    ".hallExamTitle"
                                )
                                .forEach(
                                    function(title){

                                        title.style.setProperty(
                                            "width",
                                            "100%",
                                            "important"
                                        );

                                        title.style.setProperty(
                                            "height",
                                            "15mm",
                                            "important"
                                        );

                                        title.style.setProperty(
                                            "margin",
                                            "0",
                                            "important"
                                        );

                                        title.style.setProperty(
                                            "padding",
                                            "0",
                                            "important"
                                        );

                                        title.style.setProperty(
                                            "display",
                                            "flex",
                                            "important"
                                        );

                                        title.style.setProperty(
                                            "align-items",
                                            "center",
                                            "important"
                                        );

                                        title.style.setProperty(
                                            "justify-content",
                                            "center",
                                            "important"
                                        );

                                    }
                                );


                            //================================
                            // EXAM SEPT 2026
                            //================================

                            page
                                .querySelectorAll(
                                    ".hallExamTitle h2"
                                )
                                .forEach(
                                    function(h2){

                                        h2.style.setProperty(
                                            "display",
                                            "block",
                                            "important"
                                        );

                                        h2.style.setProperty(
                                            "width",
                                            "100%",
                                            "important"
                                        );

                                        h2.style.setProperty(
                                            "height",
                                            "auto",
                                            "important"
                                        );

                                        h2.style.setProperty(
                                            "margin",
                                            "0",
                                            "important"
                                        );

                                        h2.style.setProperty(
                                            "padding",
                                            "0",
                                            "important"
                                        );

                                        h2.style.setProperty(
                                            "text-align",
                                            "center",
                                            "important"
                                        );

                                        h2.style.setProperty(
                                            "font-size",
                                            "20pt",
                                            "important"
                                        );

                                        h2.style.setProperty(
                                            "font-weight",
                                            "900",
                                            "important"
                                        );

                                        h2.style.setProperty(
                                            "line-height",
                                            "1",
                                            "important"
                                        );

                                        h2.style.setProperty(
                                            "white-space",
                                            "nowrap",
                                            "important"
                                        );

                                        h2.style.setProperty(
                                            "color",
                                            "#ffffff",
                                            "important"
                                        );

                                    }
                                );


                            //================================
                            // PRACTICAL / VIVA / THEORY
                            // RIGHT TITLE
                            //================================

                            page
                                .querySelectorAll(
                                    ".hallCardTitle"
                                )
                                .forEach(
                                    function(title){

                                        title.style.setProperty(
                                            "position",
                                            "absolute",
                                            "important"
                                        );

                                        title.style.setProperty(
                                            "top",
                                            "0",
                                            "important"
                                        );

                                        title.style.setProperty(
                                            "right",
                                            "3mm",
                                            "important"
                                        );

                                        title.style.setProperty(
                                            "width",
                                            "38mm",
                                            "important"
                                        );

                                        title.style.setProperty(
                                            "height",
                                            "15mm",
                                            "important"
                                        );

                                        title.style.setProperty(
                                            "display",
                                            "flex",
                                            "important"
                                        );

                                        title.style.setProperty(
                                            "align-items",
                                            "center",
                                            "important"
                                        );

                                        title.style.setProperty(
                                            "justify-content",
                                            "flex-end",
                                            "important"
                                        );

                                        title.style.setProperty(
                                            "z-index",
                                            "1001",
                                            "important"
                                        );

                                    }
                                );


                            //================================
                            // STUDENT SECTION
                            //
                            // DETAILS LEFT
                            // PHOTO RIGHT
                            //================================

                            page
                                .querySelectorAll(
                                    ".hallStudentSection"
                                )
                                .forEach(
                                    function(section){

                                        section.style.setProperty(
                                            "display",
                                            "grid",
                                            "important"
                                        );

                                        section.style.setProperty(
                                            "grid-template-columns",
                                            "minmax(0,1fr) 35mm",
                                            "important"
                                        );

                                        section.style.setProperty(
                                            "gap",
                                            "3mm",
                                            "important"
                                        );

                                        section.style.setProperty(
                                            "align-items",
                                            "center",
                                            "important"
                                        );

                                        section.style.setProperty(
                                            "width",
                                            "100%",
                                            "important"
                                        );

                                        section.style.setProperty(
                                            "height",
                                            "41mm",
                                            "important"
                                        );

                                        section.style.setProperty(
                                            "min-height",
                                            "41mm",
                                            "important"
                                        );

                                        section.style.setProperty(
                                            "max-height",
                                            "41mm",
                                            "important"
                                        );

                                        section.style.setProperty(
                                            "margin-top",
                                            "2.5mm",
                                            "important"
                                        );

                                        section.style.setProperty(
                                            "padding",
                                            "2mm",
                                            "important"
                                        );

                                        section.style.setProperty(
                                            "box-sizing",
                                            "border-box",
                                            "important"
                                        );

                                        // Photo border clipping
                                        // prevent karna hai

                                        section.style.setProperty(
                                            "overflow",
                                            "visible",
                                            "important"
                                        );

                                    }
                                );


                            //================================
                            // STUDENT DETAILS
                            //
                            // SAME LEFT POSITION
                            //================================

                            page
                                .querySelectorAll(
                                    ".hallStudentDetails"
                                )
                                .forEach(
                                    function(details){

                                        details.style.setProperty(
                                            "grid-column",
                                            "1",
                                            "important"
                                        );

                                        details.style.setProperty(
                                            "grid-row",
                                            "1",
                                            "important"
                                        );

                                        details.style.setProperty(
                                            "width",
                                            "100%",
                                            "important"
                                        );

                                        details.style.setProperty(
                                            "height",
                                            "37mm",
                                            "important"
                                        );

                                        details.style.setProperty(
                                            "min-height",
                                            "37mm",
                                            "important"
                                        );

                                        details.style.setProperty(
                                            "max-height",
                                            "37mm",
                                            "important"
                                        );

                                        details.style.setProperty(
                                            "display",
                                            "flex",
                                            "important"
                                        );

                                        details.style.setProperty(
                                            "flex-direction",
                                            "column",
                                            "important"
                                        );

                                        details.style.setProperty(
                                            "justify-content",
                                            "center",
                                            "important"
                                        );

                                        details.style.setProperty(
                                            "align-items",
                                            "center",
                                            "important"
                                        );

                                        details.style.setProperty(
                                            "gap",
                                            "0",
                                            "important"
                                        );

                                        details.style.setProperty(
                                            "overflow",
                                            "visible",
                                            "important"
                                        );

                                    }
                                );


                            //================================
                            // DETAIL ROWS
                            //
                            // DATA SAME
                            // POSITION SAME
                            // ONLY TEXT-LINE GAP FIX
                            //================================

                            page
                                .querySelectorAll(
                                    ".hallRow"
                                )
                                .forEach(
                                    function(row){

                                        row.style.setProperty(
                                            "width",
                                            "96%",
                                            "important"
                                        );

                                        row.style.setProperty(
                                            "height",
                                            "5.1mm",
                                            "important"
                                        );

                                        row.style.setProperty(
                                            "min-height",
                                            "5.1mm",
                                            "important"
                                        );

                                        row.style.setProperty(
                                            "max-height",
                                            "5.1mm",
                                            "important"
                                        );

                                        row.style.setProperty(
                                            "flex",
                                            "0 0 5.1mm",
                                            "important"
                                        );

                                        row.style.setProperty(
                                            "display",
                                            "grid",
                                            "important"
                                        );

                                        row.style.setProperty(
                                            "grid-template-columns",
                                            "40mm minmax(0,1fr)",
                                            "important"
                                        );

                                        row.style.setProperty(
                                            "align-items",
                                            "center",
                                            "important"
                                        );

                                        // Line ke neeche
                                        // thoda breathing space

                                        row.style.setProperty(
                                            "padding",
                                            "0 1mm 0.8mm 1mm",
                                            "important"
                                        );

                                        row.style.setProperty(
                                            "margin",
                                            "0",
                                            "important"
                                        );

                                        row.style.setProperty(
                                            "box-sizing",
                                            "border-box",
                                            "important"
                                        );

                                        row.style.setProperty(
                                            "overflow",
                                            "visible",
                                            "important"
                                        );

                                        row.style.setProperty(
                                            "text-overflow",
                                            "clip",
                                            "important"
                                        );

                                    }
                                );


                            //================================
                            // DETAIL LABELS
                            //================================

                            page
                                .querySelectorAll(
                                    ".hallRow span"
                                )
                                .forEach(
                                    function(label){

                                        label.style.setProperty(
                                            "height",
                                            "auto",
                                            "important"
                                        );

                                        label.style.setProperty(
                                            "max-height",
                                            "none",
                                            "important"
                                        );

                                        label.style.setProperty(
                                            "overflow",
                                            "visible",
                                            "important"
                                        );

                                        label.style.setProperty(
                                            "text-overflow",
                                            "clip",
                                            "important"
                                        );

                                        label.style.setProperty(
                                            "white-space",
                                            "nowrap",
                                            "important"
                                        );

                                        label.style.setProperty(
                                            "line-height",
                                            "1",
                                            "important"
                                        );

                                        label.style.setProperty(
                                            "font-size",
                                            "7.7pt",
                                            "important"
                                        );

                                        // Line se thoda upar

                                        label.style.setProperty(
                                            "transform",
                                            "translateY(-0.25mm)",
                                            "important"
                                        );

                                    }
                                );


                            //================================
                            // DETAIL VALUES
                            //
                            // KAMR2007 ETC.
                            // LINE KO TOUCH NAHI KAREGA
                            //================================

                            page
                                .querySelectorAll(
                                    ".hallRow strong"
                                )
                                .forEach(
                                    function(value){

                                        value.style.setProperty(
                                            "height",
                                            "auto",
                                            "important"
                                        );

                                        value.style.setProperty(
                                            "max-height",
                                            "none",
                                            "important"
                                        );

                                        value.style.setProperty(
                                            "overflow",
                                            "visible",
                                            "important"
                                        );

                                        value.style.setProperty(
                                            "text-overflow",
                                            "clip",
                                            "important"
                                        );

                                        value.style.setProperty(
                                            "white-space",
                                            "nowrap",
                                            "important"
                                        );

                                        value.style.setProperty(
                                            "line-height",
                                            "1",
                                            "important"
                                        );

                                        value.style.setProperty(
                                            "font-size",
                                            "8.6pt",
                                            "important"
                                        );

                                        // Value ko line se
                                        // thoda upar shift

                                        value.style.setProperty(
                                            "transform",
                                            "translateY(-0.35mm)",
                                            "important"
                                        );

                                    }
                                );


                            //================================
                            // PHOTO BOX
                            //
                            // RIGHT SIDE
                            //================================

                            page
                                .querySelectorAll(
                                    ".hallPhotoBox"
                                )
                                .forEach(
                                    function(photoBox){

                                        photoBox.style.setProperty(
                                            "grid-column",
                                            "2",
                                            "important"
                                        );

                                        photoBox.style.setProperty(
                                            "grid-row",
                                            "1",
                                            "important"
                                        );

                                        photoBox.style.setProperty(
                                            "justify-self",
                                            "center",
                                            "important"
                                        );

                                        photoBox.style.setProperty(
                                            "align-self",
                                            "center",
                                            "important"
                                        );

                                        photoBox.style.setProperty(
                                            "width",
                                            "30mm",
                                            "important"
                                        );

                                        // Border clipping
                                        // avoid

                                        photoBox.style.setProperty(
                                            "height",
                                            "35mm",
                                            "important"
                                        );

                                        photoBox.style.setProperty(
                                            "min-height",
                                            "35mm",
                                            "important"
                                        );

                                        photoBox.style.setProperty(
                                            "max-height",
                                            "35mm",
                                            "important"
                                        );

                                        photoBox.style.setProperty(
                                            "margin",
                                            "0 auto",
                                            "important"
                                        );

                                        photoBox.style.setProperty(
                                            "padding",
                                            "0",
                                            "important"
                                        );

                                        photoBox.style.setProperty(
                                            "position",
                                            "relative",
                                            "important"
                                        );

                                        photoBox.style.setProperty(
                                            "display",
                                            "block",
                                            "important"
                                        );

                                        photoBox.style.setProperty(
                                            "background",
                                            "transparent",
                                            "important"
                                        );

                                        photoBox.style.setProperty(
                                            "border",
                                            "none",
                                            "important"
                                        );

                                        photoBox.style.setProperty(
                                            "box-shadow",
                                            "none",
                                            "important"
                                        );

                                        photoBox.style.setProperty(
                                            "overflow",
                                            "visible",
                                            "important"
                                        );

                                        photoBox.style.setProperty(
                                            "transform",
                                            "none",
                                            "important"
                                        );

                                    }
                                );


                            //================================
                            // CENTRE CODE
                            //
                            // PHOTO KE EXACT ABOVE
                            //================================

                            const centreCodeStyle =
                                clonedDocument.createElement(
                                    "style"
                                );


                            centreCodeStyle.textContent = `

                                #hallTicketPage .hallPhotoBox::before{

                                    content:"CENTRE CODE 101" !important;

                                    position:absolute !important;

                                    top:0 !important;

                                    left:0 !important;

                                    right:0 !important;

                                    width:100% !important;

                                    height:4.5mm !important;

                                    margin:0 !important;

                                    padding:0 !important;

                                    display:flex !important;

                                    align-items:center !important;

                                    justify-content:center !important;

                                    transform:none !important;

                                    font-size:6.8pt !important;

                                    font-weight:800 !important;

                                    line-height:1 !important;

                                    white-space:nowrap !important;

                                    color:#52677d !important;

                                    z-index:50 !important;

                                }

                            `;


                            clonedDocument.head.appendChild(
                                centreCodeStyle
                            );


                            //================================
                            // PHOTO
                            //
                            // CENTRE CODE KE JUST NICHE
                            //
                            // NO bottom:0
                            //================================

                            page
                                .querySelectorAll(
                                    ".hallPhotoBox img"
                                )
                                .forEach(
                                    function(img){

                                        img.style.setProperty(
                                            "position",
                                            "absolute",
                                            "important"
                                        );

                                        img.style.setProperty(
                                            "left",
                                            "84%",
                                            "important"
                                        );

                                        // IMPORTANT
                                        // Centre code 0-4.5mm
                                        // Photo starts at 6mm

                                        img.style.setProperty(
                                            "top",
                                            "6mm",
                                            "important"
                                        );

                                        img.style.setProperty(
                                            "bottom",
                                            "auto",
                                            "important"
                                        );

                                        img.style.setProperty(
                                            "transform",
                                            "translateX(-50%)",
                                            "important"
                                        );

                                        img.style.setProperty(
                                            "width",
                                            "20mm",
                                            "important"
                                        );

                                        img.style.setProperty(
                                            "height",
                                            "24mm",
                                            "important"
                                        );

                                        img.style.setProperty(
                                            "max-width",
                                            "20mm",
                                            "important"
                                        );

                                        img.style.setProperty(
                                            "max-height",
                                            "24mm",
                                            "important"
                                        );

                                        img.style.setProperty(
                                            "min-width",
                                            "0",
                                            "important"
                                        );

                                        img.style.setProperty(
                                            "min-height",
                                            "0",
                                            "important"
                                        );

                                        img.style.setProperty(
                                            "padding",
                                            "1mm",
                                            "important"
                                        );

                                        img.style.setProperty(
                                            "box-sizing",
                                            "border-box",
                                            "important"
                                        );

                                        img.style.setProperty(
                                            "object-fit",
                                            "cover",
                                            "important"
                                        );

                                        img.style.setProperty(
                                            "object-position",
                                            "center center",
                                            "important"
                                        );

                                        img.style.setProperty(
                                            "background",
                                            "#ffffff",
                                            "important"
                                        );

                                        // PHOTO BORDER

                                        img.style.setProperty(
                                            "border",
                                            "1px solid #b5c3d1",
                                            "important"
                                        );

                                        img.style.setProperty(
                                            "border-radius",
                                            "1.5mm",
                                            "important"
                                        );

                                        img.style.setProperty(
                                            "box-shadow",
                                            "0 2px 5px rgba(20,45,70,.16), 0 0 0 1px rgba(198,164,75,.45)",
                                            "important"
                                        );

                                    }
                                );


                            //================================
                            // SIGNATURE AREA
                            //================================

                            page
                                .querySelectorAll(
                                    ".hallBottom"
                                )
                                .forEach(
                                    function(bottom){

                                        bottom.style.setProperty(
                                            "height",
                                            "15mm",
                                            "important"
                                        );

                                        bottom.style.setProperty(
                                            "min-height",
                                            "15mm",
                                            "important"
                                        );

                                        bottom.style.setProperty(
                                            "max-height",
                                            "15mm",
                                            "important"
                                        );

                                        bottom.style.setProperty(
                                            "margin-top",
                                            "2mm",
                                            "important"
                                        );

                                        bottom.style.setProperty(
                                            "overflow",
                                            "visible",
                                            "important"
                                        );

                                    }
                                );


                            //================================
                            // SIGNATURE BOXES
                            //================================

                            page
                                .querySelectorAll(
                                    ".hallSignBox"
                                )
                                .forEach(
                                    function(sign){

                                        sign.style.setProperty(
                                            "height",
                                            "13mm",
                                            "important"
                                        );

                                        sign.style.setProperty(
                                            "min-height",
                                            "13mm",
                                            "important"
                                        );

                                        sign.style.setProperty(
                                            "overflow",
                                            "visible",
                                            "important"
                                        );

                                    }
                                );


                            //================================
                            // VENUE
                            //================================

                            page
                                .querySelectorAll(
                                    ".hallVenue"
                                )
                                .forEach(
                                    function(venue){

                                        venue.style.setProperty(
                                            "height",
                                            "auto",
                                            "important"
                                        );

                                        venue.style.setProperty(
                                            "max-height",
                                            "5mm",
                                            "important"
                                        );

                                        venue.style.setProperty(
                                            "overflow",
                                            "visible",
                                            "important"
                                        );

                                        venue.style.setProperty(
                                            "font-size",
                                            "8.3pt",
                                            "important"
                                        );

                                        venue.style.setProperty(
                                            "line-height",
                                            "1.2",
                                            "important"
                                        );

                                    }
                                );

                        }

                    }
            );


        //================================================
        // CHECK CANVAS
        //================================================

        if(
            !canvas ||
            canvas.width <= 0 ||
            canvas.height <= 0
        ){

            throw new Error(
                "Canvas generation failed."
            );

        }


        //================================================
        // CONVERT CANVAS TO IMAGE
        //================================================

        const imageData =
            canvas.toDataURL(
                "image/png"
            );


        //================================================
        // CREATE PDF
        //================================================

        const { jsPDF } =
            window.jspdf;


        const pdf =
            new jsPDF({

                orientation:
                    "portrait",

                unit:
                    "mm",

                format:
                    "a4",

                compress:
                    true

            });


        //================================================
        // A4 DIMENSIONS
        //================================================

        const A4_WIDTH =
            210;

        const A4_HEIGHT =
            297;


        //================================================
        // HALL TICKET CONTENT
        // SAME AS CURRENT
        //================================================

        const CONTENT_WIDTH =
            202;

        const CONTENT_HEIGHT =
            273;


        //================================================
        // CENTER ON A4
        //================================================

        const left =
            (
                A4_WIDTH -
                CONTENT_WIDTH
            ) / 2;


        const top =
            (
                A4_HEIGHT -
                CONTENT_HEIGHT
            ) / 2;


        //================================================
        // ADD HALL TICKET IMAGE
        //================================================

        pdf.addImage(

            imageData,

            "PNG",

            left,

            top,

            CONTENT_WIDTH,

            CONTENT_HEIGHT,

            undefined,

            "FAST"

        );


        //================================================
        // FILE NAME
        //================================================

        const regBox =
            document.getElementById(
                "hallTicketRegNo"
            );


        let downloadRegNo =
            regBox
                ? regBox.value.trim()
                : "Student";


        downloadRegNo =
            downloadRegNo.replace(
                /[^a-zA-Z0-9_-]/g,
                "_"
            );


        //================================================
        // DOWNLOAD
        //================================================

        pdf.save(

            "Hall_Ticket_" +
            downloadRegNo +
            ".pdf"

        );

    }

    catch(error){

        console.error(
            "Hall Ticket PDF Error:",
            error
        );


        alert(
            "Unable to generate Hall Ticket PDF."
        );

    }

    finally{

        if(downloadBtn){

            downloadBtn.disabled =
                false;

            downloadBtn.innerHTML =
                "Download PDF";
        }

    }

}
//====================================================
// CHECK HALL TICKET PUBLISH STATUS
// SETTINGS!B16
// ON  = OPEN HALL TICKET
// OFF = SHOW ALERT
//====================================================

//====================================================
// CHECK HALL TICKET PUBLISH STATUS
// SETTINGS!B16
//====================================================

function checkHallTicketPublished(){

    console.log(
        "Checking Hall Ticket Publish Status..."
    );


    const url =
        SCRIPT_URL +
        "?action=hallTicketStatus";


    console.log(
        "Hall Ticket Status URL:",
        url
    );


    fetch(url)

    .then(function(response){

        if(!response.ok){

            throw new Error(
                "Server Error: " +
                response.status
            );

        }

        return response.json();

    })


    .then(function(data){

        console.log(
            "Hall Ticket Publish Response:",
            data
        );


        //============================================
        // ON
        //============================================

        if(
            data.status ===
            "ON"
        ){

            console.log(
                "Hall Ticket is published."
            );


            openHallTicketVerifyPage();

            return;

        }


        //============================================
        // OFF
        //============================================

        alert(
            "Hall Ticket not published yet."
        );

    })


    .catch(function(error){

        console.error(
            "Hall Ticket Status Error:",
            error
        );

        alert(
            "Unable to check Hall Ticket status."
        );

    });
}
//====================================================
// DATE-WISE RESULT PDF
// PROFESSIONAL ADMIN VERSION
//====================================================

function openDateWiseResultPDF(){

    //================================================
    // ADMIN CHECK
    //================================================

    if(isAdminMode !== true){

        alert(
            "Admin verification required."
        );

        return;
    }


    if(!adminToken){

        alert(
            "Admin session expired."
        );

        return;
    }


    //================================================
    // GET MODAL
    //================================================

    const modal =
        document.getElementById(
            "dateWiseResultModal"
        );


    const dateInput =
        document.getElementById(
            "dateWiseResultPDFInput"
        );

//================================================
// PAPER DROPDOWN
// FETCH PAPERS FROM SHEET
//================================================

let paperSelect =
    document.getElementById(
        "dateWiseResultPaperInput"
    );

if(!paperSelect){

    paperSelect =
        document.createElement("select");

    paperSelect.id =
        "dateWiseResultPaperInput";

    paperSelect.style.cssText = `
        width:100%;
        padding:12px 14px;
        margin-top:12px;
        border:1px solid #d1d5db;
        border-radius:8px;
        font-size:15px;
        background:#fff;
        box-sizing:border-box;
    `;

    paperSelect.innerHTML = `
        <option value="">
            Loading papers...
        </option>
    `;

    dateInput.parentNode.insertBefore(
        paperSelect,
        dateInput.nextSibling
    );


    //================================================
    // FETCH UNIQUE PAPERS FROM RESULT SHEET
    //================================================

    fetch(
        SCRIPT_URL +
        "?action=getResultPapers" +
        "&adminToken=" +
        encodeURIComponent(adminToken) +
        "&_=" +
        Date.now()
    )
    .then(function(response){
        return response.json();
    })
    .then(function(data){

        paperSelect.innerHTML = `
            <option value="">
                Select Paper
            </option>
        `;

        if(
            data.status === "success" &&
            Array.isArray(data.papers)
        ){

            data.papers.forEach(function(paper){

                if(!paper){
                    return;
                }

                const option =
                    document.createElement("option");

                option.value = paper;
                option.textContent = paper;

                paperSelect.appendChild(
                    option
                );

            });

        }

    })
    .catch(function(error){

        console.error(
            "Paper loading error:",
            error
        );

        paperSelect.innerHTML = `
            <option value="">
                Unable to load papers
            </option>
        `;

    });

}
    const preview =
        document.getElementById(
            "dateWiseResultPreview"
        );


    if(!modal || !dateInput){

        alert(
            "Date selection panel not found."
        );

        return;
    }


    //================================================
    // RESET
    //================================================

    dateInput.value = "";


    if(preview){

        preview.className =
            "dateWisePreview";

        preview.innerHTML =
            "Select a date to continue.";

    }


    //================================================
    // SHOW MODAL
    //================================================

    modal.classList.remove(
        "hidden"
    );


    //================================================
    // OPEN CALENDAR
    //================================================

    setTimeout(function(){

        try{

            if(
                typeof dateInput.showPicker ===
                "function"
            ){

                dateInput.showPicker();

            }

        }
        catch(error){

            console.log(
                "Calendar open:",
                error
            );

        }

    },150);

}


//====================================================
// CLOSE DATE PDF MODAL
//====================================================

function closeDateWiseResultPDF(){

    const modal =
        document.getElementById(
            "dateWiseResultModal"
        );


    if(modal){

        modal.classList.add(
            "hidden"
        );

    }

}


//====================================================
// DATE CHANGE
//====================================================

document.addEventListener(
    "change",
    function(event){

        //============================================
        // DATE SELECTED
        //============================================

        if(
            event.target &&
            event.target.id ===
            "dateWiseResultPDFInput"
        ){

            const selectedDate =
                event.target.value;

            updateDateWisePDFPreview(
                selectedDate
            );


            //========================================
            // PAPER DROPDOWN
            //========================================

            const paperSelect =
                document.getElementById(
                    "dateWiseResultPaperInput"
                );

            if(!paperSelect){
                return;
            }


            // RESET
            paperSelect.innerHTML =
                `
                <option value="">
                    Loading papers...
                </option>
                `;


            if(!selectedDate){

                paperSelect.innerHTML =
                    `
                    <option value="">
                        Select Paper
                    </option>
                    `;

                return;
            }


            //========================================
            // FETCH SELECTED DATE RESULTS
            //========================================

            const url =
                SCRIPT_URL +

                "?action=dateWiseResults" +

                "&adminToken=" +
                encodeURIComponent(
                    adminToken
                ) +

                "&date=" +
                encodeURIComponent(
                    selectedDate
                ) +

                "&_=" +
                Date.now();


            fetch(url)

            .then(function(response){

                if(!response.ok){

                    throw new Error(
                        "Unable to load papers."
                    );

                }

                return response.json();

            })

            .then(function(data){

                console.log(
                    "DATE-WISE PAPER RESPONSE:",
                    data
                );


                //====================================
                // CLEAR
                //====================================

                paperSelect.innerHTML =
                    `
                    <option value="">
                        Select Paper
                    </option>
                    `;


                if(
                    !data ||
                    data.status !== "SUCCESS" ||
                    !Array.isArray(
                        data.results
                    )
                ){

                    return;

                }


                //====================================
                // UNIQUE PAPERS
                //====================================

                const paperSet =
                    new Set();


                data.results.forEach(
                    function(result){

                        const paper =
                            String(
                                result.paper ||
                                ""
                            ).trim();


                        if(paper !== ""){

                            paperSet.add(
                                paper
                            );

                        }

                    }
                );


                //====================================
                // ADD PAPERS
                //====================================

                Array.from(
                    paperSet
                )
                .sort()
                .forEach(
                    function(paper){

                        const option =
                            document.createElement(
                                "option"
                            );

                        option.value =
                            paper;

                        option.textContent =
                            paper;

                        paperSelect.appendChild(
                            option
                        );

                    }
                );


                if(
                    paperSelect.options.length === 1
                ){

                    paperSelect.innerHTML =
                        `
                        <option value="">
                            No Paper Found
                        </option>
                        `;

                }

            })

            .catch(function(error){

                console.error(
                    "Paper Loading Error:",
                    error
                );

                paperSelect.innerHTML =
                    `
                    <option value="">
                        Unable to load papers
                    </option>
                    `;

            });

        }

    }
);

//====================================================
// DATE PREVIEW
//====================================================

function updateDateWisePDFPreview(
    selectedDate
){

    const preview =
        document.getElementById(
            "dateWiseResultPreview"
        );


    if(!preview){

        return;

    }


    if(!selectedDate){

        preview.className =
            "dateWisePreview";

        preview.innerHTML =
            "Select a date to continue.";

        return;

    }


    preview.className =
        "dateWisePreview active";


    preview.innerHTML =
        "Selected Result Date : " +
        formatPDFResultDate(
            selectedDate
        );

}


//====================================================
// GENERATE SELECTED DATE PDF
//====================================================

function generateSelectedDatePDF(){

    //================================================
    // ADMIN CHECK
    //================================================

    if(isAdminMode !== true){

        alert(
            "Admin verification required."
        );

        return;

    }


    if(!adminToken){

        alert(
            "Admin session expired."
        );

        return;

    }


    //================================================
    // DATE
    //================================================

    const dateInput =
        document.getElementById(
            "dateWiseResultPDFInput"
        );


    const selectedDate =
        dateInput
        ? dateInput.value
        : "";
const paperInput =
    document.getElementById(
        "dateWiseResultPaperInput"
    );

const selectedPaper =
    paperInput
    ? paperInput.value.trim()
    : "";

    if(!selectedDate){

        alert(
            "Please select an examination date."
        );

        if(dateInput){

            dateInput.focus();

        }

        return;
//================================================
// SELECTED PAPER
//================================================

const paperInput =
    document.getElementById(
        "dateWiseResultPaperInput"
    );

const selectedPaper =
    paperInput
    ? paperInput.value.trim()
    : "";

if(!selectedPaper){

    alert(
        "Please select a paper."
    );

    if(paperInput){
        paperInput.focus();
    }

    return;
}
    }


    //================================================
    // BUTTON
    //================================================

    const button =
        document.getElementById(
            "generateDateWisePDFBtn"
        );


    if(button){

        button.disabled = true;

        button.innerHTML =
            "⏳ Preparing PDF...";

    }


    //================================================
    // PREVIEW
    //================================================

    const preview =
        document.getElementById(
            "dateWiseResultPreview"
        );


    if(preview){

        preview.className =
            "dateWisePreview active";

        preview.innerHTML =
            "Loading results for " +
            formatPDFResultDate(
                selectedDate
            ) +
            "...";

    }


    //================================================
    // API URL
    //================================================

    const url =
        SCRIPT_URL +

        "?action=dateWiseResults" +

        "&adminToken=" +
        encodeURIComponent(
            adminToken
        ) +

        "&date=" +
        encodeURIComponent(
            selectedDate
        ) +
"&paper=" +
encodeURIComponent(
    selectedPaper
) +
        "&_=" +
        Date.now();


    console.log(
        "DATE-WISE RESULT URL:",
        url
    );


    //================================================
    // FETCH
    //================================================

    fetch(url)

    .then(function(response){

        if(!response.ok){

            throw new Error(
                "Server Error: " +
                response.status
            );

        }

        return response.json();

    })


    .then(function(data){

        console.log(
            "DATE-WISE RESULT RESPONSE:",
            data
        );


        //============================================
        // AUTH
        //============================================

        if(
            data &&
            data.status ===
            "UNAUTHORIZED"
        ){

            isAdminMode = false;

            adminToken = "";

            closeDateWiseResultPDF();

            alert(
                "Admin verification required."
            );

            return;

        }


        //============================================
        // ERROR
        //============================================

        if(
            !data ||
            data.status !==
            "SUCCESS"
        ){

            throw new Error(
                data &&
                data.message
                ?
                data.message
                :
                "Unable to load results."
            );

        }


        //============================================
        // RESULTS
        //============================================

        const results =
            Array.isArray(
                data.results
            )
            ?
            data.results
            :
            [];


        //============================================
        // NO RESULT
        //============================================

        if(
            results.length === 0
        ){

            if(preview){

                preview.className =
                    "dateWisePreview";

                preview.innerHTML =
                    "❌ No result found for " +
                    formatPDFResultDate(
                        selectedDate
                    );

            }


            if(button){

                button.disabled = false;

                button.innerHTML =
                    "📄 Generate PDF";

            }


            return;

        }


        //============================================
        // CLOSE MODAL
        //============================================

        closeDateWiseResultPDF();


        //============================================
        // GENERATE PDF
        //============================================

        generateDateWiseResultPDF(
            results,
            selectedDate
        );

    })


    .catch(function(error){

        console.error(
            "DATE-WISE PDF ERROR:",
            error
        );


        if(preview){

            preview.className =
                "dateWisePreview";

            preview.innerHTML =
                "❌ " +
                error.message;

        }


        alert(
            error.message ||
            "Unable to generate Result PDF."
        );

    })


    .finally(function(){

        if(button){

            button.disabled = false;

            button.innerHTML =
                " Generate PDF";

        }

    });

}


//====================================================
// NORMALIZE RESULT DATE
// Handles:
// YYYY-MM-DD
// DD-MM-YYYY
// DD/MM/YYYY
// MM/DD/YYYY
// Google Date / ISO Date
//====================================================

function normalizePDFResultDate(value){

    if(
        value === null ||
        value === undefined
    ){
        return "";
    }

    const date =
        String(value).trim();

    if(date === ""){
        return "";
    }


    //================================================
    // SHEET FORMAT:
    // M/D/YYYY HH:MM:SS
    // Example:
    // 8/21/2026 20:54:26
    //================================================

    const match =
        date.match(
            /^(\d{1,2})\/(\d{1,2})\/(\d{4})/
        );

    if(match){

        const month =
            String(match[1])
            .padStart(2,"0");

        const day =
            String(match[2])
            .padStart(2,"0");

        const year =
            match[3];

        return (
            year +
            "-" +
            month +
            "-" +
            day
        );
    }


    //================================================
    // YYYY-MM-DD
    //================================================

    const isoMatch =
        date.match(
            /^(\d{4})-(\d{1,2})-(\d{1,2})/
        );

    if(isoMatch){

        return (
            isoMatch[1] +
            "-" +
            String(isoMatch[2])
                .padStart(2,"0") +
            "-" +
            String(isoMatch[3])
                .padStart(2,"0")
        );
    }


    //================================================
    // DD-MM-YYYY / DD/MM/YYYY
    //================================================

    const indianMatch =
        date.match(
            /^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/
        );

    if(indianMatch){

        return (
            indianMatch[3] +
            "-" +
            String(indianMatch[2])
                .padStart(2,"0") +
            "-" +
            String(indianMatch[1])
                .padStart(2,"0")
        );
    }


    return "";
}



//====================================================
// FORMAT DATE
//====================================================

function formatPDFResultDate(
    date
){

    const parts =
        String(date)
        .split("-");


    if(
        parts.length !== 3
    ){

        return date;

    }


    return (
        parts[2] +
        "-" +
        parts[1] +
        "-" +
        parts[0]
    );

}

//====================================================
// DATE-WISE RESULT PDF GENERATOR
//====================================================

function generateDateWiseResultPDF(results, selectedDate){

    //================================================
    // CHECK JSPDF
    //================================================

    if(
        !window.jspdf ||
        !window.jspdf.jsPDF
    ){

        alert("PDF generator is not loaded.");
        return;

    }

    if(
        !Array.isArray(results) ||
        results.length === 0
    ){

        alert("No result found for selected date.");
        return;

    }

    //================================================
    // CREATE PDF
    //================================================

    const { jsPDF } = window.jspdf;

    const pdf = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
        compress: true
    });

    const pageWidth = 297;
    const pageHeight = 210;

    //================================================
    // PAGE BORDER
    //================================================

    pdf.setDrawColor(20,70,140);
    pdf.setLineWidth(0.8);

    pdf.rect(
        7,
        7,
        pageWidth - 14,
        pageHeight - 14
    );

    //================================================
    // HEADER
    //================================================

    pdf.setFillColor(20,70,140);

    pdf.roundedRect(
        8,
        8,
        pageWidth - 16,
        27,
        3,
        3,
        "F"
    );

    //================================================
    // INSTITUTE NAME
    //================================================

    pdf.setTextColor(255,255,255);

    pdf.setFont(
        "helvetica",
        "bold"
    );

    pdf.setFontSize(19);

    pdf.text(
        "IKON INSTITUTE",
        pageWidth / 2,
        18,
        {
            align: "center"
        }
    );

    pdf.setFontSize(10);

    pdf.setFont(
        "helvetica",
        "normal"
    );

    pdf.text(
        "ONLINE EXAMINATION RESULT REPORT",
        pageWidth / 2,
        25,
        {
            align: "center"
        }
    );

    //================================================
    // DATE
    //================================================

    pdf.setTextColor(30,30,30);

    pdf.setFont(
        "helvetica",
        "bold"
    );

    pdf.setFontSize(12);

    pdf.text(
        "Result Date : " +
        formatPDFResultDate(selectedDate),
        15,
        45
    );

    //================================================
    // TOTAL STUDENTS
    //================================================

    pdf.setFont(
        "helvetica",
        "normal"
    );

    pdf.setFontSize(10);

    pdf.text(
        "Total Candidates : " +
        results.length,
        pageWidth - 15,
        45,
        {
            align: "right"
        }
    );

    //================================================
    // TABLE SETTINGS
    //================================================

    const startY = 52;

    const marginLeft = 12;

    const rowHeight = 9;

    const headerHeight = 12;

    const tableWidth = 273;

    //================================================
    // COLUMN WIDTHS
    // DATE AND GRADE REMOVED
    //================================================

   const colWidths = [
    15, // S.No.
    32, // Reg No
    50, // Student Name
    47, // Paper
    30, // Total Questions
    28, // Correct
    28, // Wrong
    43  // Unattempted
];
    //================================================
    // COLUMN HEADINGS
    //================================================

   const headers = [
    "S.No.",
    "Reg No",
    "Student Name",
    "Paper",
    "Total Questions",
    "Correct",
    "Wrong",
    "Unattempted"
];
    //================================================
    // DRAW HEADER
    //================================================

   let x = marginLeft;

pdf.setDrawColor(180,190,205);

headers.forEach(function(header,index){

    // IMPORTANT:
    // Fill color must be set BEFORE every cell
    pdf.setFillColor(30,80,150);

    pdf.rect(
        x,
        startY,
        colWidths[index],
        headerHeight,
        "FD"
    );

    pdf.setTextColor(
        255,
        255,
        255
    );

    pdf.setFont(
        "helvetica",
        "bold"
    );

    pdf.setFontSize(8);

    pdf.text(
        header,
        x + colWidths[index] / 2,
        startY + 7.5,
        {
            align: "center"
        }
    );

    x += colWidths[index];

});

    //================================================
    // TABLE DATA
    //================================================

    let y =
        startY +
        headerHeight;

    results.forEach(function(result,index){

        //============================================
        // NEW PAGE
        //============================================

        if(
            y + rowHeight >
            pageHeight - 15
        ){

            pdf.addPage();

            pdf.setDrawColor(20,70,140);
            pdf.setLineWidth(0.8);

            pdf.rect(
                7,
                7,
                pageWidth - 14,
                pageHeight - 14
            );

            y = 15;

        }

        //============================================
        // DATA VALUES
        //============================================

        const reg =
            result.regNo ??
            result.RegNo ??
            result["Reg No"] ??
            "";

        const name =
            result.name ??
            result.Name ??
            "";

        const paper =
            result.paper ??
            result.Paper ??
            result.paperName ??
            "";
const total =
    result.totalQuestions ??
    result["Total Questions"] ??
    result.total ??
    (
        Number(result.correctAnswer ?? result.correct ?? 0) +
        Number(result.wrongAnswer ?? result.wrong ?? 0) +
        Number(result.unattempted ?? result.Unattempted ?? 0)
    );

        const correct =
            result.correctAnswer ??
            result["Correct Answer"] ??
            result.correct ??
            "";

        const wrong =
            result.wrongAnswer ??
            result["Wrong Answer"] ??
            result.wrong ??
            "";

        const unattempted =
            result.unattempted ??
            result.Unattempted ??
            "";

        const percentage =
            result.percentage ??
            result.Percentage ??
            "";

       const row = [
    index + 1,
    reg,
    name,
    paper,
    total,
    correct,
    wrong,
    unattempted
];

        //============================================
        // ALTERNATE ROW
        //============================================

        if(index % 2 === 0){

            pdf.setFillColor(
                245,
                248,
                252
            );

        }
        else{

            pdf.setFillColor(
                255,
                255,
                255
            );

        }

        //============================================
        // DRAW CELLS
        //============================================

        x = marginLeft;

row.forEach(function(value,colIndex){

    //============================================
    // SET FILL COLOR FOR EVERY CELL
    //============================================

    if(index % 2 === 0){

        pdf.setFillColor(
            245,
            248,
            252
        );

    }
    else{

        pdf.setFillColor(
            255,
            255,
            255
        );

    }

    pdf.setDrawColor(
        200,
        205,
        215
    );

    //============================================
    // DRAW CELL
    //============================================

    pdf.rect(
        x,
        y,
        colWidths[colIndex],
        rowHeight,
        "FD"
    );

    //============================================
    // TEXT COLOR
    //============================================

    pdf.setTextColor(
        35,
        35,
        35
    );

    pdf.setFont(
        "helvetica",
        colIndex === 1
            ? "bold"
            : "normal"
    );

    pdf.setFontSize(
        colIndex === 1
            ? 8.5
            : 8
    );

    let text =
        String(value ?? "");

    //============================================
    // LIMIT LONG TEXT
    //============================================

    const maxWidth =
        colWidths[colIndex] - 4;

    while(
        text.length > 3 &&
        pdf.getTextWidth(text) >
        maxWidth
    ){

        text =
            text.substring(
                0,
                text.length - 4
            ) +
            "...";

    }

    pdf.text(
        text,
        x + colWidths[colIndex] / 2,
        y + 6,
        {
            align: "center"
        }
    );

    x += colWidths[colIndex];

});
            y += rowHeight;

});
    //================================================
    // FOOTER
    //================================================

    pdf.setFont(
        "helvetica",
        "normal"
    );

    pdf.setFontSize(8);

    pdf.setTextColor(
        100,
        100,
        100
    );

    pdf.text(
        "IKON Institute | Online Examination System",
        pageWidth / 2,
        pageHeight - 11,
        {
            align: "center"
        }
    );

    //================================================
    // FILE NAME
    //================================================

    const safeDate =
        formatPDFResultDate(
            selectedDate
        ).replace(
            /[^0-9-]/g,
            "-"
        );

    pdf.save(
        "IKON_Result_Report_" +
        safeDate +
        ".pdf"
    );

}


//====================================================
// 3-TAP SECRET RESULT PDF ACCESS
//====================================================

(function(){

    let tapCount = 0;
    let tapTimer = null;

    const title =
        document.getElementById("testTitle");

    if(!title){

        console.error(
            "3-Tap Error: testTitle not found."
        );

        return;

    }

    function handleThreeTap(){

        tapCount++;

        console.log(
            "Title Tap Count:",
            tapCount
        );

        clearTimeout(
            tapTimer
        );

        tapTimer =
            setTimeout(
                function(){

                    tapCount = 0;

                },
                1000
            );

        //============================================
        // THREE TAP
        //============================================

        if(tapCount === 3){

            tapCount = 0;

            clearTimeout(
                tapTimer
            );

            console.log(
                "3-Tap PDF Access Activated"
            );

            //========================================
            // PDF ACCESS MODE
            //========================================

            pdfAdminAccess = true;

            //========================================
            // OPEN ADMIN VERIFICATION
            //========================================

            if(
                typeof openAdminVerify ===
                "function"
            ){

                openAdminVerify();

            }
            else{

                console.error(
                    "openAdminVerify() function not found."
                );

                alert(
                    "Admin access is not available."
                );

            }

        }

    }

    //================================================
    // POINTER EVENT
    //================================================

    title.addEventListener(
        "pointerup",
        handleThreeTap
    );

})();
//====================================================
// 3 TAP SECRET RESULT PDF ACCESS
//====================================================

(function(){

    let tapCount = 0;
    let tapTimer = null;

    const title =
        document.getElementById("testTitle");

    if(!title){

        console.error(
            "3-Tap Error: testTitle not found."
        );

        return;
    }


    function handleThreeTap(){

        tapCount++;


        console.log(
            "Title Tap Count:",
            tapCount
        );


        clearTimeout(
            tapTimer
        );


        tapTimer =
            setTimeout(
                function(){

                    tapCount = 0;

                },
                1000
            );


        //============================================
        // THREE TAP
        //============================================

        if(tapCount === 3){

            tapCount = 0;

            clearTimeout(
                tapTimer
            );


            console.log(
                "3-Tap PDF Access Activated"
            );


            //========================================
            // PDF FLOW ACTIVE
            //========================================

            pdfAdminAccess = true;


            //========================================
            // OPEN ADMIN VERIFICATION
            //========================================

            if(
                typeof openAdminVerify ===
                "function"
            ){

                openAdminVerify();

            }
            else{

                console.error(
                    "openAdminVerify() function not found."
                );

                alert(
                    "Admin access is not available."
                );

            }

        }

    }


    //================================================
    // POINTER EVENT
    //================================================

    title.addEventListener(
        "pointerup",
        handleThreeTap
    );

})();
//====================================================
// PROFESSIONAL EXAM ENDED SCREEN
//====================================================

function showExamEndedScreen(endTime){

    //------------------------------------------
    // STOP EVERYTHING
    //------------------------------------------

    stopTimer();
    stopStatusChecker();

    if(
        studentTimeChecker !== null
    ){

        clearInterval(
            studentTimeChecker
        );

        studentTimeChecker = null;

    }

    //------------------------------------------
    // EXAM STATE
    //------------------------------------------

    examStarted = false;
    examSubmitted = true;
    focusLock = true;

    //------------------------------------------
    // HIDE ALL EXAM PAGES
    //------------------------------------------

    const pages = [
        "loginPage",
        "waitingPage",
        "examTypePage",
        "theoryPaperPage",
        "practicalPaperPage",
        "practicalPage",
        "verificationPage",
        "practicalVerificationPage",
        "instructionPage",
        "examArea",
        "testPage",
        "successPage"
    ];

    pages.forEach(function(id){

        document
            .getElementById(id)
            ?.classList.add("hidden");

    });

    //------------------------------------------
    // CREATE END PAGE
    //------------------------------------------

    let endPage =
        document.getElementById(
            "examEndedPage"
        );

    if(!endPage){

        endPage =
            document.createElement("div");

        endPage.id =
            "examEndedPage";

        document.body.appendChild(
            endPage
        );

    }

    //------------------------------------------
    // PROFESSIONAL DESIGN
    //------------------------------------------

    endPage.innerHTML = `

        <div class="exam-ended-wrapper">

            <div class="exam-ended-card">

                <div class="exam-ended-icon">
                    ✓
                </div>

                <div class="exam-ended-title">
                    Examination Time Has Ended
                </div>

                <div class="exam-ended-line"></div>

                <p class="exam-ended-message">
                    Your examination time has been completed.
                </p>

                <div class="exam-ended-info">

                    <div class="exam-ended-label">
                        EXAMINATION STATUS
                    </div>

                    <div class="exam-ended-status">
                        TIME COMPLETED
                    </div>

                </div>

                ${
                    endTime
                    ?
                    `
                    <div class="exam-ended-time">
                        End Time : ${endTime}
                    </div>
                    `
                    :
                    ""
                }

                <div class="exam-ended-footer">
                    IKON INSTITUTE ONLINE EXAM PORTAL
                </div>

            </div>

        </div>

    `;

    //------------------------------------------
    // SHOW PAGE
    //------------------------------------------

    endPage.style.display =
        "block";

}
//====================================================
// SAVE TEST BEFORE PAGE / BROWSER CLOSE
//====================================================

window.addEventListener(
    "beforeunload",
    function () {

        if (
            examStarted &&
            !examSubmitted
        ) {

            saveResumeState();

        }

    }
);


window.addEventListener(
    "pagehide",
    function () {

        if (
            examStarted &&
            !examSubmitted
        ) {

            // Save current answers/time only. Never auto-submit on refresh.
            saveResumeState();

        }

    }
);
//====================================================
// MOCK TEST SYSTEM - FINAL FIXED VERSION
//====================================================

let mockQuestions = [];
let currentMockIdx = 0;
let mockTimerInterval = null;
let mockTimeLeft = 45 * 60;

let mockAnswerState = {};
let currentMockSheet = "";


//====================================================
// OPEN MOCK TEST MODAL
// FINAL ISOLATED FIX
//====================================================

function openMockTestModal(event) {

    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    const pages = [
        "loginPage",
        "examTypePage",
        "theoryPage",
        "practicalPage",
        "examFormPage",
        "resultVerifyPage",
        "hallTicketVerifyPage",
        "mockTestPage"
    ];

    pages.forEach(function(id) {
        const el = document.getElementById(id);

        if (el) {
            el.classList.add("hidden");
            el.style.setProperty("display", "none", "important");
            el.style.visibility = "hidden";
            el.style.opacity = "0";
            el.style.pointerEvents = "none";
        }
    });

    const modal = document.getElementById("mockTestModal");

    if (!modal) {
        console.error("mockTestModal not found");
        return;
    }

    modal.classList.remove("hidden");

    modal.style.setProperty("display", "flex", "important");
    modal.style.visibility = "visible";
    modal.style.opacity = "1";
    modal.style.pointerEvents = "auto";
    modal.style.position = "fixed";
    modal.style.inset = "0";
    modal.style.zIndex = "999999";

    window.scrollTo({
        top: 0,
        behavior: "instant"
    });
}

//====================================================
// CLOSE MOCK TEST PAPER SELECTION
//====================================================

//====================================================
// CLOSE MOCK TEST MODAL
//====================================================

function closeMockTestModal() {

    const mockModal =
        document.getElementById(
            "mockTestModal"
        );

    const mockPage =
        document.getElementById(
            "mockTestPage"
        );

    const loginPage =
        document.getElementById(
            "loginPage"
        );


    // Hide modal
    if (mockModal) {

        mockModal.classList.add(
            "hidden"
        );

        mockModal.style.setProperty(
            "display",
            "none",
            "important"
        );

        mockModal.style.visibility =
            "hidden";

        mockModal.style.opacity =
            "0";

    }


    // Hide mock page
    if (mockPage) {

        mockPage.classList.add(
            "hidden"
        );

        mockPage.style.setProperty(
            "display",
            "none",
            "important"
        );

    }


    // Show login
    if (loginPage) {

        loginPage.classList.remove(
            "hidden"
        );

        loginPage.style.setProperty(
            "display",
            "flex",
            "important"
        );

        loginPage.style.visibility =
            "visible";

        loginPage.style.opacity =
            "1";

    }


    window.scrollTo({
        top: 0,
        behavior: "instant"
    });

}

//====================================================
// START SELECTED MOCK TEST
//====================================================

function startMockTest(sheetName) {

    console.log(
        "Starting Mock Test:",
        sheetName
    );


    const modal =
        document.getElementById("mockTestModal");

    const loginPage =
        document.getElementById("loginPage");

    const mockPage =
        document.getElementById("mockTestPage");

    const title =
        document.getElementById("mockTestTitle");

    const questionArea =
        document.getElementById("mockQuestionArea");

    const palette =
        document.getElementById("mockQuestionPalette");


    if (!mockPage) {

        alert(
            "Mock Test page not found."
        );

        return;

    }


    //================================================
    // SAVE SELECTED PAPER
    //================================================

    currentMockSheet =
        String(sheetName || "").trim();


    //================================================
    // RESET OLD TEST
    //================================================

    clearInterval(
        mockTimerInterval
    );

    mockTimerInterval = null;

    mockQuestions = [];

    currentMockIdx = 0;

    mockAnswerState = {};

    mockTimeLeft = 45 * 60;


    //================================================
    // HIDE LOGIN
    //================================================

    if (loginPage) {

        loginPage.classList.add("hidden");

        loginPage.style.setProperty(
            "display",
            "none",
            "important"
        );

    }


    //================================================
    // HIDE PAPER MODAL
    //================================================

    if (modal) {

        modal.classList.add("hidden");

        modal.style.setProperty(
            "display",
            "none",
            "important"
        );

    }


    //================================================
    // SHOW MOCK TEST PAGE
    //================================================

    mockPage.classList.remove("hidden");

    mockPage.style.setProperty(
        "display",
        "block",
        "important"
    );

    mockPage.style.visibility =
        "visible";

    mockPage.style.opacity =
        "1";
mockPage.style.pointerEvents =
    "auto";

    //================================================
    // SHOW PAPER NAME
    //================================================

    if (title) {

        title.textContent =
            currentMockSheet.toUpperCase();

    }


    //================================================
    // RESET PALETTE
    //================================================

    if (palette) {

        palette.style.display =
            "block";

    }


    //================================================
    // LOADING SCREEN
    //================================================

    if (questionArea) {

        questionArea.innerHTML = `

            <div class="mock-loading-box">

                <div class="mock-loading-icon">
                    ⏳
                </div>

                <h2>
                    Loading Mock Test...
                </h2>

                <p>
                    Please wait while questions are loading.
                </p>

                <strong>
                    ${escapeMockHTML(
                        currentMockSheet
                    )}
                </strong>

            </div>

        `;

    }


    //================================================
    // TIMER DISPLAY
    //================================================

    updateMockTimerDisplay();


    //================================================
    // API URL
    //================================================

    const apiURL =
        SCRIPT_URL +
        "?action=getMockQuestions" +
        "&sheetName=" +
        encodeURIComponent(
            currentMockSheet
        );


    console.log(
        "Mock Test API:",
        apiURL
    );


    //================================================
    // LOAD QUESTIONS
    //================================================

    fetch(apiURL)

    .then(function(response) {

        if (!response.ok) {

            throw new Error(
                "Server Error: " +
                response.status
            );

        }

        return response.text();

    })


    .then(function(text) {

        console.log(
            "Mock API Response:",
            text
        );


        let data;

        try {

            data =
                JSON.parse(text);

        }

        catch(error) {

            throw new Error(
                "Server ne valid JSON response nahi diya."
            );

        }


        console.log(
            "Mock Data:",
            data
        );


        if (
            !data ||
            data.status !== "SUCCESS"
        ) {

            throw new Error(
                data?.message ||
                "Questions load nahi ho paaye."
            );

        }


        if (
            !Array.isArray(
                data.questions
            )
        ) {

            throw new Error(
                "Questions data invalid hai."
            );

        }


        mockQuestions =
            data.questions;


        if (
            mockQuestions.length === 0
        ) {

            throw new Error(
                "Is paper ke liye koi question nahi mila."
            );

        }


        //================================================
        // START FIRST QUESTION
        //================================================

        currentMockIdx = 0;

        mockAnswerState = {};


        buildMockPalette();

        renderMockQuestion();

        startMockTimer();


        console.log(
            "Mock Test Started:",
            currentMockSheet
        );

    })


    .catch(function(error) {

        console.error(
            "Mock Test Error:",
            error
        );


        clearInterval(
            mockTimerInterval
        );

        mockTimerInterval = null;


        if (questionArea) {

            questionArea.innerHTML = `

                <div class="mock-error-box">

                    <div class="mock-error-icon">
                        ⚠️
                    </div>

                    <h2>
                        Mock Test Load Failed
                    </h2>

                    <p>
                        ${escapeMockHTML(
                            error.message ||
                            "Questions load nahi ho paaye."
                        )}
                    </p>

                    <button
                        type="button"
                        class="secondary"
                        onclick="closeMockTestModal()">

                        ← Back to Login

                    </button>

                </div>

            `;

        }

    });

}


//====================================================
// MOCK TIMER
//====================================================

function startMockTimer() {

    clearInterval(
        mockTimerInterval
    );


    updateMockTimerDisplay();


    mockTimerInterval =
        setInterval(function() {

            mockTimeLeft--;


            updateMockTimerDisplay();


            if (
                mockTimeLeft <= 0
            ) {

                clearInterval(
                    mockTimerInterval
                );

                mockTimerInterval = null;


                alert(
                    "Time Completed!"
                );


                submitMockTest();

            }

        }, 1000);

}


//====================================================
// UPDATE MOCK TIMER
//====================================================

function updateMockTimerDisplay() {

    const timer =
        document.getElementById(
            "mockTimer"
        );


    if (!timer) {

        return;

    }


    const mins =
        Math.floor(
            mockTimeLeft / 60
        );


    const secs =
        mockTimeLeft % 60;


    timer.textContent =
        "⏱️ " +
        String(mins).padStart(2, "0") +
        ":" +
        String(secs).padStart(2, "0");

}


//====================================================
// RENDER MOCK QUESTION
//====================================================

function renderMockQuestion() {

    if (
        !mockQuestions ||
        mockQuestions.length === 0
    ) {

        return;

    }


    const questionArea =
        document.getElementById(
            "mockQuestionArea"
        );


    if (!questionArea) {

        return;

    }


    const q =
        mockQuestions[
            currentMockIdx
        ];


    if (!q) {

        return;

    }


    const options = [

        q.opt1,
        q.opt2,
        q.opt3,
        q.opt4

    ];


    const correctAnswer =
        String(
            q.correct || ""
        ).trim();


    const savedState =
        mockAnswerState[
            currentMockIdx
        ] || null;


    let html = `

        <div class="mock-question-card">

            <div class="mock-question-number">

                Question
                ${currentMockIdx + 1}
                of
                ${mockQuestions.length}

            </div>


            <div class="mock-question-english">

                <strong>
                    English:
                </strong>

                ${escapeMockHTML(
                    q.question || ""
                )}

            </div>


            <div class="mock-question-hindi">

                <strong>
                    हिंदी:
                </strong>

                ${escapeMockHTML(
                    q.hindiQuestion || ""
                )}

            </div>


            <div
                id="optionsGroup"
                class="mock-options-group">

    `;


    options.forEach(function(
        optText,
        index
    ) {

        const option =
            String(
                optText || ""
            ).trim();


        if (!option) {

            return;

        }


        let optionClass = "";

        let disabled = "";


        if (savedState) {

            disabled =
                "disabled";


            if (
                option.toLowerCase() ===
                correctAnswer.toLowerCase()
            ) {

                optionClass =
                    "correct-opt";

            }


            if (
                savedState.selected &&
                option.toLowerCase() ===
                savedState.selected.toLowerCase() &&
                option.toLowerCase() !==
                correctAnswer.toLowerCase()
            ) {

                optionClass =
                    "wrong-opt";

            }

        }


        html += `

            <button
                type="button"
                class="mock-option-btn ${optionClass}"
                ${disabled}
                onclick="selectMockAnswer(this)">

                <span class="mock-option-letter">
                    ${String.fromCharCode(65 + index)}
                </span>

                <span>
                    ${escapeMockHTML(option)}
                </span>

            </button>

        `;

    });


    html += `

            </div>


            <div
                id="ansExplanation"
                class="mock-answer-explanation
                ${savedState ? "" : "hidden"}">

                ${
                    savedState
                    ?
                    `
                    ✅ Correct Answer:
                    <strong>
                        ${escapeMockHTML(
                            correctAnswer
                        )}
                    </strong>
                    `
                    :
                    ""
                }

            </div>

        </div>

    `;


    questionArea.innerHTML =
        html;


    buildMockPalette();


    updateMockNavigation();

}


//====================================================
// SELECT ANSWER
//====================================================

function selectMockAnswer(
    btnElement
) {

    if (
        !mockQuestions ||
        mockQuestions.length === 0
    ) {

        return;

    }


    const q =
        mockQuestions[
            currentMockIdx
        ];


    if (!q) {

        return;

    }


    const correctOpt =
        String(
            q.correct || ""
        ).trim();


    const selectedOpt =
        String(
            btnElement.innerText || ""
        )
        .replace(/^[A-D]\s*/, "")
        .trim();


    const isCorrect =
        selectedOpt.toLowerCase() ===
        correctOpt.toLowerCase();


    mockAnswerState[
        currentMockIdx
    ] = {

        selected:
            selectedOpt,

        correct:
            correctOpt,

        isCorrect:
            isCorrect

    };


    const parent =
        document.getElementById(
            "optionsGroup"
        );


    if (!parent) {

        return;

    }


    const allBtns =
        Array.from(
            parent.querySelectorAll(
                ".mock-option-btn"
            )
        );


    allBtns.forEach(function(btn) {

        btn.disabled = true;

    });


    if (isCorrect) {

        btnElement.classList.add(
            "correct-opt"
        );

    }

    else {

        btnElement.classList.add(
            "wrong-opt"
        );


        allBtns.forEach(
            function(btn) {

                const text =
                    String(
                        btn.innerText || ""
                    )
                    .replace(
                        /^[A-D]\s*/,
                        ""
                    )
                    .trim();


                if (
                    text.toLowerCase() ===
                    correctOpt.toLowerCase()
                ) {

                    btn.classList.add(
                        "correct-opt"
                    );

                }

            }
        );

    }


    const explanation =
        document.getElementById(
            "ansExplanation"
        );


    if (explanation) {

        explanation.innerHTML = `

            ✅ Correct Answer:
            <strong>
                ${escapeMockHTML(
                    correctOpt
                )}
            </strong>

        `;

        explanation.classList.remove(
            "hidden"
        );

    }


    buildMockPalette();

    updateMockNavigation();

}


//====================================================
// BUILD QUESTION PALETTE
//====================================================

function buildMockPalette() {

    const container =
        document.getElementById(
            "mockPaletteButtons"
        );


    if (!container) {

        return;

    }


    container.innerHTML = "";


    mockQuestions.forEach(
        function(q, index) {

            const btn =
                document.createElement(
                    "button"
                );


            btn.type = "button";

            btn.className =
                "mock-palette-btn";


            btn.textContent =
                index + 1;


            if (
                index === currentMockIdx
            ) {

                btn.classList.add(
                    "current"
                );

            }

            else if (
                mockAnswerState[index]
            ) {

                btn.classList.add(
                    "answered"
                );

            }

            else {

                btn.classList.add(
                    "unvisited"
                );

            }


            btn.onclick =
                function() {

                    goToMockQuestion(
                        index
                    );

                };


            container.appendChild(
                btn
            );

        }
    );

}


//====================================================
// GO TO QUESTION
//====================================================

function goToMockQuestion(index) {

    if (
        index < 0 ||
        index >= mockQuestions.length
    ) {

        return;

    }


    currentMockIdx =
        index;


    renderMockQuestion();

}


//====================================================
// NEXT QUESTION
//====================================================

function nextMockQuestion() {

    if (
        !mockQuestions ||
        mockQuestions.length === 0
    ) {

        return;

    }


    if (
        currentMockIdx <
        mockQuestions.length - 1
    ) {

        currentMockIdx++;

        renderMockQuestion();

        return;

    }


    submitMockTest();

}


//====================================================
// PREVIOUS QUESTION
//====================================================

function prevMockQuestion() {

    if (
        currentMockIdx > 0
    ) {

        currentMockIdx--;

        renderMockQuestion();

    }

}


//====================================================
// NAVIGATION BUTTON STATE
//====================================================

function updateMockNavigation() {

    const prev =
        document.getElementById(
            "mockPrevBtn"
        );

    const next =
        document.getElementById(
            "mockNextBtn"
        );


    if (prev) {

        prev.disabled =
            currentMockIdx === 0;

    }


    if (next) {

        next.textContent =
            currentMockIdx ===
            mockQuestions.length - 1
            ? "✓ Submit Test"
            : "Next →";

    }

}


//====================================================
// EXIT MOCK TEST
//====================================================

function exitMockTest() {

    clearInterval(
        mockTimerInterval
    );

    mockTimerInterval = null;


    const mockPage =
        document.getElementById(
            "mockTestPage"
        );

    const modal =
        document.getElementById(
            "mockTestModal"
        );

    const loginPage =
        document.getElementById(
            "loginPage"
        );


    if (mockPage) {

        mockPage.classList.add(
            "hidden"
        );

        mockPage.style.setProperty(
            "display",
            "none",
            "important"
        );

    }


    if (modal) {

        modal.classList.add(
            "hidden"
        );

        modal.style.setProperty(
            "display",
            "none",
            "important"
        );

    }


    if (loginPage) {

        loginPage.classList.remove(
            "hidden"
        );

        loginPage.style.setProperty(
            "display",
            "flex",
            "important"
        );

    }


    mockQuestions = [];

    currentMockIdx = 0;

    mockAnswerState = {};

    currentMockSheet = "";

    mockTimeLeft =
        45 * 60;

}


//====================================================
// ESCAPE HTML
//====================================================

function escapeMockHTML(value) {

    return String(
        value ?? ""
    )
    .replace(
        /&/g,
        "&amp;"
    )
    .replace(
        /</g,
        "&lt;"
    )
    .replace(
        />/g,
        "&gt;"
    )
    .replace(
        /"/g,
        "&quot;"
    )
    .replace(
        /'/g,
        "&#039;"
    );

}


//====================================================
// SUBMIT MOCK TEST
//====================================================

function submitMockTest() {

    const attempted =
        Object.keys(
            mockAnswerState
        ).filter(function(index) {

            return (
                mockAnswerState[index] &&
                mockAnswerState[index].selected
            );

        }).length;


    if (attempted === 0) {

        alert(
            "Please attempt at least one question before submitting."
        );

        return;

    }


    if (
        !confirm(
            "Are you sure you want to submit the Mock Test?"
        )
    ) {

        return;

    }


    clearInterval(
        mockTimerInterval
    );

    mockTimerInterval = null;


    const total =
        mockQuestions.length;


    let right = 0;

    let wrong = 0;


    Object.keys(
        mockAnswerState
    ).forEach(function(index) {

        const answer =
            mockAnswerState[index];


        if (
            !answer ||
            !answer.selected
        ) {

            return;

        }


        if (
            answer.isCorrect
        ) {

            right++;

        }

        else {

            wrong++;

        }

    });


    const unattempted =
        total -
        attempted;


    const percentage =
        total > 0
        ?
        ((right / total) * 100).toFixed(2)
        :
        "0.00";


    const questionArea =
        document.getElementById(
            "mockQuestionArea"
        );


    if (!questionArea) {

        return;

    }


    questionArea.innerHTML = `

        <div class="mock-result-box">

            <h2>
                🎉 Mock Test Completed
            </h2>

            <div class="mock-result-grid">

                <div class="mock-result-card">
                    <strong>${total}</strong>
                    <span>Total Questions</span>
                </div>

                <div class="mock-result-card">
                    <strong>${attempted}</strong>
                    <span>Attempted</span>
                </div>

                <div class="mock-result-card">
                    <strong>${right}</strong>
                    <span>Correct</span>
                </div>

                <div class="mock-result-card">
                    <strong>${wrong}</strong>
                    <span>Wrong</span>
                </div>

                <div class="mock-result-card">
                    <strong>${unattempted}</strong>
                    <span>Unattempted</span>
                </div>

                <div class="mock-result-card">
                    <strong>${percentage}%</strong>
                    <span>Score</span>
                </div>

            </div>


            <button
                type="button"
                class="primary"
                onclick="exitMockTest()">

                ← Back to Login

            </button>

        </div>

    `;


    const navigation =
        document.querySelector(
            ".mock-test-navigation"
        );


    if (navigation) {

        navigation.style.display =
            "none";

    }


    const palette =
        document.getElementById(
            "mockQuestionPalette"
        );


    if (palette) {

        palette.style.display =
            "none";

    }

}

function buildMockPalette() {

    const container =
        document.getElementById("mockPaletteButtons");

    if (!container) return;

    container.innerHTML = "";

    mockQuestions.forEach(function(q, index) {

        const btn =
            document.createElement("button");

        btn.type = "button";

        btn.className =
            "mock-palette-btn";

        btn.textContent =
            index + 1;

        // Current Question
        if (index === currentMockIdx) {

            btn.classList.add("current");

        }

        // Answered Question
        else if (
            mockAnswerState[index]
        ) {

            btn.classList.add("answered");

        }

        // Not Answered
        else {

            btn.classList.add("unvisited");

        }

        btn.onclick = function() {

            goToMockQuestion(index);

        };

        container.appendChild(btn);

    });
}
function goToMockQuestion(index) {

    if (
        index < 0 ||
        index >= mockQuestions.length
    ) {
        return;
    }

    currentMockIdx = index;

    renderMockQuestion();

}
//====================================================
// IKON DEVICE FINGERPRINT
//====================================================

async function getDeviceFingerprint() {

  const deviceData = {

    userAgent:
      navigator.userAgent || "",

    platform:
      navigator.platform || "",

    language:
      navigator.language || "",

    screenWidth:
      screen.width || "",

    screenHeight:
      screen.height || "",

    colorDepth:
      screen.colorDepth || "",

    hardwareConcurrency:
      navigator.hardwareConcurrency || "",

    deviceMemory:
      navigator.deviceMemory || "",

    maxTouchPoints:
      navigator.maxTouchPoints || 0,

    timezone:
      Intl.DateTimeFormat().resolvedOptions().timeZone || "",

    timezoneOffset:
      new Date().getTimezoneOffset()

  };


  // सभी device information को एक string में बदलना
  const deviceString =
    JSON.stringify(deviceData);


  // SHA-256 Hash बनाना
  const encoded =
    new TextEncoder().encode(
      deviceString
    );


  const hashBuffer =
    await crypto.subtle.digest(
      "SHA-256",
      encoded
    );


  const hashArray =
    Array.from(
      new Uint8Array(hashBuffer)
    );


  const fingerprint =
    hashArray
      .map(
        byte =>
          byte
            .toString(16)
            .padStart(2, "0")
      )
      .join("");


  return fingerprint;
}
// ============================================================
// IKON APPROVED DEVICE MANAGEMENT
// ADMIN ONLY
// ============================================================


// ============================================================
// OPEN DEVICE MANAGEMENT
// ============================================================

async function openDeviceManagement(){

    // ---------------------------------------------
    // ADMIN SECURITY
    // ---------------------------------------------

    if(isAdminMode !== true){

        alert("Admin verification required.");

        return;
    }


    if(!adminToken){

        alert("Admin session expired. Please verify again.");

        return;
    }


    // ---------------------------------------------
    // HIDE OTHER ADMIN PAGES
    // ---------------------------------------------

    document
        .getElementById("studentResultPage")
        ?.classList.add("hidden");

    document
        .getElementById("adminAnswerDetailsPage")
        ?.classList.add("hidden");

    document
        .getElementById("analyticsPage")
        ?.classList.add("hidden");

    document
        .getElementById("analyticsAccess")
        ?.classList.add("hidden");


    // ---------------------------------------------
    // SHOW DEVICE PAGE
    // ---------------------------------------------

    const page =
        document.getElementById("adminDevicePage");

    if(!page){

        alert("Device Management page not found.");

        return;
    }


    page.classList.remove("hidden");


    // ---------------------------------------------
    // GENERATE CURRENT FINGERPRINT
    // ---------------------------------------------

    try{

        const fingerprint =
            await getDeviceFingerprint();


        const status =
            document.getElementById(
                "deviceFingerprintStatus"
            );

        const icon =
            document.getElementById(
                "fingerprintStatusIcon"
            );


        if(status){

            status.innerHTML =
                fingerprint;

        }


        if(icon){

            icon.innerHTML = "✅";

        }


    }catch(error){

        console.error(
            "Fingerprint Error:",
            error
        );

        const status =
            document.getElementById(
                "deviceFingerprintStatus"
            );

        const icon =
            document.getElementById(
                "fingerprintStatusIcon"
            );


        if(status){

            status.innerHTML =
                "Unable to generate device fingerprint.";

        }


        if(icon){

            icon.innerHTML = "❌";

        }

    }


    // ---------------------------------------------
    // LOAD DEVICES
    // ---------------------------------------------

    loadApprovedDevices();

}



// ============================================================
// CLOSE DEVICE MANAGEMENT
// ============================================================

function closeDeviceManagement(){

    document
        .getElementById("adminDevicePage")
        ?.classList.add("hidden");


    // Show Admin Result Page again

    if(isAdminMode === true){

        document
            .getElementById("studentResultPage")
            ?.classList.remove("hidden");

    }

}



// ============================================================
// ADD CURRENT DEVICE
// ============================================================

async function addCurrentDevice(){

    if(isAdminMode !== true){

        alert(
            "Admin verification required."
        );

        return;
    }


    if(!adminToken){

        alert(
            "Admin session expired."
        );

        return;
    }


    const deviceType =
        document
            .getElementById("deviceType")
            ?.value
            .trim();


    const deviceModel =
        document
            .getElementById("deviceModel")
            ?.value
            .trim();


    const deviceName =
        document
            .getElementById("deviceName")
            ?.value
            .trim();


    if(deviceName === ""){

        alert(
            "Please enter Device Name."
        );

        document
            .getElementById("deviceName")
            ?.focus();

        return;
    }


    // ---------------------------------------------
    // GET FINGERPRINT
    // ---------------------------------------------

    let fingerprint = "";


    try{

        fingerprint =
            await getDeviceFingerprint();

    }catch(error){

        console.error(error);

        alert(
            "Unable to generate device fingerprint."
        );

        return;
    }


    if(!fingerprint){

        alert(
            "Device fingerprint not available."
        );

        return;
    }


    // ---------------------------------------------
    // BUTTON
    // ---------------------------------------------

    const button =
        document.querySelector(
            ".deviceAddBtn"
        );


    const oldText =
        button
            ? button.innerHTML
            : "";


    if(button){

        button.disabled = true;

        button.innerHTML =
            "⏳ Adding Device...";

    }


    // ---------------------------------------------
    // URL
    // ---------------------------------------------

    const url =
        SCRIPT_URL +
        "?action=addDevice" +
        "&adminToken=" +
        encodeURIComponent(adminToken) +
        "&deviceType=" +
        encodeURIComponent(deviceType) +
        "&modelNo=" +
        encodeURIComponent(deviceModel) +
        "&deviceName=" +
        encodeURIComponent(deviceName) +
        "&fingerprint=" +
        encodeURIComponent(fingerprint);


    try{

        const response =
            await fetch(url);


        if(!response.ok){

            throw new Error(
                "Server Error: " +
                response.status
            );

        }


        const data =
            await response.json();


        console.log(
            "ADD DEVICE:",
            data
        );


        if(data.status === "SUCCESS"){

            alert(
                "Device approved successfully.\n\n" +
                "Device ID: " +
                (data.deviceId || "")
            );


            // Clear fields

            const nameBox =
                document.getElementById(
                    "deviceName"
                );

            const modelBox =
                document.getElementById(
                    "deviceModel"
                );


            if(nameBox){

                nameBox.value = "";

            }


            if(modelBox){

                modelBox.value = "";

            }


            // Reload

            loadApprovedDevices();


            return;

        }


        if(
            data.status === "DUPLICATE"
        ){

            alert(
                "This device is already registered."
            );

            return;

        }


        if(
            data.status === "UNAUTHORIZED"
        ){

            alert(
                "Admin session expired. Please verify again."
            );

            return;

        }


        alert(
            data.message ||
            "Unable to add device."
        );


    }catch(error){

        console.error(
            "Add Device Error:",
            error
        );


        alert(
            "Unable to connect with server."
        );

    }finally{

        if(button){

            button.disabled = false;

            button.innerHTML =
                oldText;

        }

    }

}



// ============================================================
// LOAD APPROVED DEVICES
// ============================================================

async function loadApprovedDevices(){

    if(isAdminMode !== true){

        return;
    }


    if(!adminToken){

        return;
    }


    const body =
        document.getElementById(
            "approvedDevicesBody"
        );


    if(!body){

        return;
    }


    body.innerHTML = `
        <tr>
            <td
                colspan="7"
                class="deviceLoading">
                ⏳ Loading approved devices...
            </td>
        </tr>
    `;


    const url =
        SCRIPT_URL +
        "?action=deviceList" +
        "&adminToken=" +
        encodeURIComponent(adminToken);


    try{

        const response =
            await fetch(url);


        if(!response.ok){

            throw new Error(
                "Server Error: " +
                response.status
            );

        }


        const data =
            await response.json();


        console.log(
            "DEVICE LIST:",
            data
        );


        if(
            data.status === "UNAUTHORIZED"
        ){

            body.innerHTML = `
                <tr>
                    <td
                        colspan="7"
                        class="deviceLoading">
                        Admin session expired.
                    </td>
                </tr>
            `;

            return;
        }


        const devices =
            Array.isArray(data.devices)
                ? data.devices
                : [];


        if(devices.length === 0){

            body.innerHTML = `
                <tr>
                    <td
                        colspan="7"
                        class="deviceLoading">
                        No approved devices found.
                    </td>
                </tr>
            `;

            return;
        }


        body.innerHTML = "";


        devices.forEach(function(device){

            const tr =
                document.createElement("tr");


            const status =
                String(
                    device.status || ""
                ).toUpperCase();


            const statusHTML =
                status === "ACTIVE"

                    ? `
                        <span
                            class="deviceStatus active">
                            ACTIVE
                        </span>
                    `

                    : `
                        <span
                            class="deviceStatus blocked">
                            BLOCKED
                        </span>
                    `;


            const actionHTML =
                status === "ACTIVE"

                    ? `
                        <button
                            type="button"
                            class="deviceActionBtn deviceBlockBtn"
                            onclick="changeApprovedDeviceStatus(
                                '${escapeDeviceValue(device.deviceId)}',
                                'BLOCKED'
                            )">
                            Block
                        </button>
                    `

                    : `
                        <button
                            type="button"
                            class="deviceActionBtn deviceActivateBtn"
                            onclick="changeApprovedDeviceStatus(
                                '${escapeDeviceValue(device.deviceId)}',
                                'ACTIVE'
                            )">
                            Activate
                        </button>
                    `;


            tr.innerHTML = `

                <td>
                    <strong>
                        ${escapeDeviceHTML(device.deviceId)}
                    </strong>
                </td>

                <td>
                    ${escapeDeviceHTML(device.deviceType)}
                </td>

                <td>
                    ${escapeDeviceHTML(device.modelNo)}
                </td>

                <td>
                    ${escapeDeviceHTML(device.deviceName)}
                </td>

                <td>
                    ${statusHTML}
                </td>

                <td>
                    ${escapeDeviceHTML(device.lastLogin)}
                </td>

                <td>

                    <div
                        class="deviceActionGroup">

                        ${actionHTML}

                        <button
                            type="button"
                            class="deviceActionBtn deviceDeleteBtn"
                            onclick="deleteApprovedDevice(
                                '${escapeDeviceValue(device.deviceId)}'
                            )">

                            Delete

                        </button>

                    </div>

                </td>

            `;


            body.appendChild(tr);

        });


    }catch(error){

        console.error(
            "Device List Error:",
            error
        );


        body.innerHTML = `
            <tr>
                <td
                    colspan="7"
                    class="deviceLoading">
                    ❌ Unable to load devices.
                </td>
            </tr>
        `;

    }

}



// ============================================================
// CHANGE DEVICE STATUS
// ============================================================

async function changeApprovedDeviceStatus(
    deviceId,
    newStatus
){

    if(isAdminMode !== true){

        return;
    }


    if(!adminToken){

        alert(
            "Admin session expired."
        );

        return;
    }


    const actionText =
        newStatus === "ACTIVE"
            ? "activate"
            : "block";


    const confirmAction =
        confirm(
            "Are you sure you want to " +
            actionText +
            " this device?"
        );


    if(!confirmAction){

        return;
    }


    const url =
        SCRIPT_URL +
        "?action=deviceStatus" +
        "&adminToken=" +
        encodeURIComponent(adminToken) +
        "&deviceId=" +
        encodeURIComponent(deviceId) +
        "&status=" +
        encodeURIComponent(newStatus);


    try{

        const response =
            await fetch(url);


        const data =
            await response.json();


        console.log(
            "DEVICE STATUS:",
            data
        );


        if(
            data.status === "SUCCESS"
        ){

            loadApprovedDevices();

            return;

        }


        if(
            data.status === "UNAUTHORIZED"
        ){

            alert(
                "Admin session expired."
            );

            return;

        }


        alert(
            data.message ||
            "Unable to change device status."
        );


    }catch(error){

        console.error(
            "Device Status Error:",
            error
        );


        alert(
            "Unable to connect with server."
        );

    }

}



// ============================================================
// DELETE DEVICE
// ============================================================

async function deleteApprovedDevice(
    deviceId
){

    if(isAdminMode !== true){

        return;
    }


    if(!adminToken){

        alert(
            "Admin session expired."
        );

        return;
    }


    const confirmDelete =
        confirm(
            "Delete this approved device?\n\n" +
            "Student login from this device will stop working."
        );


    if(!confirmDelete){

        return;
    }


    const url =
        SCRIPT_URL +
        "?action=deleteDevice" +
        "&adminToken=" +
        encodeURIComponent(adminToken) +
        "&deviceId=" +
        encodeURIComponent(deviceId);


    try{

        const response =
            await fetch(url);


        const data =
            await response.json();


        console.log(
            "DELETE DEVICE:",
            data
        );


        if(
            data.status === "SUCCESS"
        ){

            alert(
                "Device deleted successfully."
            );


            loadApprovedDevices();

            return;

        }


        if(
            data.status === "UNAUTHORIZED"
        ){

            alert(
                "Admin session expired."
            );

            return;

        }


        alert(
            data.message ||
            "Unable to delete device."
        );


    }catch(error){

        console.error(
            "Delete Device Error:",
            error
        );


        alert(
            "Unable to connect with server."
        );

    }

}



// ============================================================
// SAFE HTML
// ============================================================

function escapeDeviceHTML(value){

    if(value === null || value === undefined){

        return "";

    }


    return String(value)

        .replace(/&/g,"&amp;")
        .replace(/</g,"&lt;")
        .replace(/>/g,"&gt;")
        .replace(/"/g,"&quot;")
        .replace(/'/g,"&#039;");

}



// ============================================================
// SAFE ATTRIBUTE VALUE
// ============================================================

function escapeDeviceValue(value){

    if(value === null || value === undefined){

        return "";

    }


    return String(value)

        .replace(/\\/g,"\\\\")
        .replace(/'/g,"\\'")

        .replace(/"/g,'\\"');

}
//====================================================
// EXAM FORM PAGE
//====================================================

let examFormStudentData = null;
let examFormEligible = false;


async function openExamFormPage() {

    //==================================================
    // CHECK EXAM FORM STATUS
    // SOURCE : Settings!B17
    // ON  = OPEN FORM
    // OFF = FORM CLOSED
    //==================================================

    try {

        const response =
            await fetch(
                SCRIPT_URL +
                "?action=examFormStatus"
            );

        if(!response.ok){

            throw new Error(
                "Server Error: " +
                response.status
            );

        }

        const data =
            await response.json();

        console.log(
            "Exam Form Status:",
            data.status
        );


        //================================================
        // FORM CLOSED
        //================================================

        if(
            String(data.status)
                .trim()
                .toUpperCase()
            !== "ON"
        ){

            const oldMessage =
                document.getElementById(
                    "examFormClosedOverlay"
                );

            if(oldMessage){
                oldMessage.remove();
            }


            const overlay =
                document.createElement("div");

            overlay.id =
                "examFormClosedOverlay";


            overlay.innerHTML = `

                <div style="
                    width:min(92%,500px);
                    box-sizing:border-box;
                    background:#ffffff;
                    border-radius:18px;
                    padding:32px 28px;
                    text-align:center;
                    box-shadow:0 20px 60px rgba(0,0,0,0.25);
                    border:1px solid #e5e7eb;
                ">

                    <div style="
                        width:68px;
                        height:68px;
                        margin:0 auto 18px;
                        border-radius:50%;
                        background:#fff7ed;
                        display:flex;
                        align-items:center;
                        justify-content:center;
                        font-size:32px;
                    ">
                        🔒
                    </div>


                    <h2 style="
                        margin:0 0 10px;
                        color:#111827;
                        font-size:24px;
                        font-weight:700;
                    ">
                        Examination Form Closed
                    </h2>


                    <p style="
                        margin:0 0 8px;
                        color:#374151;
                        font-size:16px;
                        line-height:1.6;
                    ">
                        The last date for submission of
                        the examination form has expired.
                    </p>


                    <p style="
                        margin:0 0 24px;
                        color:#6b7280;
                        font-size:14px;
                        line-height:1.6;
                    ">
                        Form submission is currently closed.
                        Please contact the institute office
                        for further assistance.
                    </p>


                    <button
                        type="button"
                        id="closeExamFormClosedBtn"
                        style="
                            border:0;
                            padding:11px 30px;
                            border-radius:9px;
                            background:#111827;
                            color:#ffffff;
                            font-size:15px;
                            font-weight:600;
                            cursor:pointer;
                        "
                    >
                        OK
                    </button>

                </div>
            `;


            overlay.style.cssText = `
                position:fixed;
                inset:0;
                z-index:999999;
                background:rgba(15,23,42,0.65);
                backdrop-filter:blur(5px);
                display:flex;
                align-items:center;
                justify-content:center;
                padding:20px;
                box-sizing:border-box;
            `;


            document.body.appendChild(
                overlay
            );


            const closeBtn =
                document.getElementById(
                    "closeExamFormClosedBtn"
                );


            if(closeBtn){

                closeBtn.onclick =
                    function(){

                        overlay.remove();

                    };

            }


            return;
        }

    }
    catch(error){

        console.error(
            "Exam Form Status Error:",
            error
        );


        const errorOverlay =
            document.createElement("div");

        errorOverlay.id =
            "examFormStatusError";


        errorOverlay.innerHTML = `

            <div style="
                width:min(92%,480px);
                box-sizing:border-box;
                background:#ffffff;
                border-radius:18px;
                padding:30px 26px;
                text-align:center;
                box-shadow:0 20px 60px rgba(0,0,0,0.25);
            ">

                <div style="
                    font-size:42px;
                    margin-bottom:12px;
                ">
                    ⚠️
                </div>


                <h2 style="
                    margin:0 0 10px;
                    color:#111827;
                    font-size:22px;
                ">
                    Unable to Check Form Status
                </h2>


                <p style="
                    margin:0 0 22px;
                    color:#6b7280;
                    font-size:14px;
                    line-height:1.6;
                ">
                    Unable to connect with the server.
                    Please check your internet connection
                    and try again.
                </p>


                <button
                    type="button"
                    id="closeExamFormStatusError"
                    style="
                        border:0;
                        padding:11px 30px;
                        border-radius:9px;
                        background:#111827;
                        color:#ffffff;
                        font-size:15px;
                        font-weight:600;
                        cursor:pointer;
                    "
                >
                    OK
                </button>

            </div>
        `;


        errorOverlay.style.cssText = `
            position:fixed;
            inset:0;
            z-index:999999;
            background:rgba(15,23,42,0.65);
            backdrop-filter:blur(5px);
            display:flex;
            align-items:center;
            justify-content:center;
            padding:20px;
            box-sizing:border-box;
        `;


        document.body.appendChild(
            errorOverlay
        );


        const closeErrorBtn =
            document.getElementById(
                "closeExamFormStatusError"
            );


        if(closeErrorBtn){

            closeErrorBtn.onclick =
                function(){

                    errorOverlay.remove();

                };

        }


        return;
    }


    //==================================================
    // ORIGINAL EXAM FORM OPENING CODE
    //==================================================

    const loginPage =
        document.getElementById(
            "loginPage"
        );

    const examFormPage =
        document.getElementById(
            "examFormPage"
        );


    if(
        !loginPage ||
        !examFormPage
    ){

        console.error(
            "Login page or Exam Form page not found."
        );

        return;
    }


    // Hide login page
    loginPage.classList.add(
        "hidden"
    );

    loginPage.style.setProperty(
        "display",
        "none",
        "important"
    );


    // Show Exam Form
    examFormPage.classList.remove(
        "hidden"
    );

    examFormPage.style.setProperty(
        "display",
        "block",
        "important"
    );


    // Reset Registration Number
    const regNo =
        document.getElementById(
            "examFormRegNo"
        );

    if(regNo){

        regNo.value = "";

    }


    // Reset eligibility
    if(
        typeof resetExamFormEligibility
        === "function"
    ){

        resetExamFormEligibility();

    }


    // Show entry section
    const entrySection =
        document.getElementById(
            "examFormEntrySection"
        );

    if(entrySection){

        entrySection.style.display =
            "block";

    }


    // Hide student details
    const studentDetails =
        document.getElementById(
            "examFormStudentDetails"
        );

    if(studentDetails){

        studentDetails.classList.add(
            "hidden"
        );

    }


    // Hide paper section
    const paperSection =
        document.getElementById(
            "examFormPaperSection"
        );

    if(paperSection){

        paperSection.classList.add(
            "hidden"
        );

    }


    // Hide preview
    const previewSection =
        document.getElementById(
            "examFormPreviewSection"
        );

    if(previewSection){

        previewSection.classList.add(
            "hidden"
        );

        previewSection.style.display =
            "none";

    }


    // Hide success message
    const successMessage =
        document.getElementById(
            "examFormSuccessMessage"
        );

    if(successMessage){

        successMessage.style.display =
            "none";

    }


    // Hide download options
    const downloadOptions =
        document.getElementById(
            "examFormDownloadOptions"
        );

    if(downloadOptions){

        downloadOptions.style.display =
            "none";

    }


    window.scrollTo({

        top:0,

        behavior:"instant"

    });

}
function backToLoginFromExamForm() {
    const examFormPage = document.getElementById("examFormPage");
    const loginPage = document.getElementById("loginPage");

    if (examFormPage) {
        examFormPage.classList.add("hidden");
        examFormPage.style.setProperty("display", "none", "important");
    }

    if (loginPage) {
        loginPage.classList.remove("hidden");
        loginPage.style.setProperty("display", "block", "important");
    }

    window.scrollTo({ top: 0, behavior: "instant" });
}
//----------------------------------------------------
// RESET FORM
//----------------------------------------------------


//----------------------------------------------------
// SHOW STUDENT DETAILS
//----------------------------------------------------

function setExamFormStudentDetails(regNo, name, course) {

    const regBox = document.getElementById("examFormDisplayRegNo");
    const nameBox = document.getElementById("examFormDisplayName");
    const courseBox = document.getElementById("examFormDisplayCourse");

    if (regBox) regBox.textContent = regNo || "--";
    if (nameBox) nameBox.textContent = name || "--";
    if (courseBox) courseBox.textContent = course || "--";
}

//====================================================
// EXAM FORM - LOAD PAPERS BY SELECTED COURSE
//====================================================

function loadExamFormPapersByCourse(course) {

    const paperSelect =
        document.getElementById("examFormPaperSelect");

    const paperDisplay =
        document.getElementById("examFormDisplayPaper");

    const message =
        document.getElementById(
            "examFormEligibilityMessage"
        );

    if (!paperSelect) return;

    const courseKey =
        String(course || "")
            .trim()
            .toUpperCase();

    const coursePapers =
        examFormStudentData &&
        examFormStudentData.coursePapers
            ? examFormStudentData.coursePapers
            : {};

    const papers =
        Array.isArray(coursePapers[courseKey])
            ? coursePapers[courseKey]
            : [];

    // Reset old eligibility
    resetExamFormEligibility();

    // Save selected course
    examFormStudentData.selectedCourse =
        course;

    examFormStudentData.course =
        course;

    // Reset paper dropdown
    paperSelect.innerHTML = "";

    paperSelect.add(
        new Option(
            "Select Exam Paper",
            ""
        )
    );

    if (!papers.length) {

        paperSelect.disabled = true;

        paperSelect.add(
            new Option(
                "No paper available for this course",
                ""
            )
        );

        if (message) {

            message.style.display = "block";

            message.textContent =
                "No exam paper is assigned under the selected course.";

            message.style.color =
                "#b45309";

        }

        if (paperDisplay) {
            paperDisplay.textContent = "--";
        }

        return;
    }

    // Add only selected course papers
    papers.forEach(function(paper) {

        paperSelect.add(
            new Option(
                String(paper),
                String(paper)
            )
        );

    });

    paperSelect.disabled = false;

    paperSelect.onchange = function() {

        resetExamFormEligibility();

        updateExamFormSelectedPaper();

        updateExamFormPreview();

    };

    if (paperDisplay) {
        paperDisplay.textContent = "--";
    }

}


//====================================================
// EXAM FORM - COURSE SELECTOR
//====================================================

function setupExamFormCourseSelector() {

    const courseBox =
        document.getElementById(
            "examFormDisplayCourse"
        );

    if (!courseBox) return;

    const courses =
        examFormStudentData &&
        Array.isArray(
            examFormStudentData.courses
        )
            ? examFormStudentData.courses
            : [];

    // Clear old course display
    courseBox.innerHTML = "";

    const courseSelect =
        document.createElement("select");

    courseSelect.id =
        "examFormCourseSelect";

    courseSelect.style.cssText = `
        width:100%;
        min-height:42px;
        padding:9px 12px;
        border:1px solid #cbd5e1;
        border-radius:8px;
        background:#ffffff;
        color:#111827;
        font-size:15px;
        font-weight:600;
        outline:none;
        box-sizing:border-box;
        cursor:pointer;
    `;

    courseSelect.add(
        new Option(
            courses.length > 1
                ? "Select Course"
                : "Select Course",
            ""
        )
    );

    courses.forEach(function(course) {

        courseSelect.add(
            new Option(
                String(course),
                String(course)
            )
        );

    });

    courseBox.appendChild(
        courseSelect
    );

    //==============================================
    // COURSE CHANGED
    //==============================================

    courseSelect.onchange =
        function() {

            const selectedCourse =
                this.value.trim();

            if (!selectedCourse) {

                examFormStudentData.selectedCourse =
                    "";

                examFormStudentData.course =
                    "";

                const paperSelect =
                    document.getElementById(
                        "examFormPaperSelect"
                    );

                if (paperSelect) {

                    paperSelect.innerHTML = "";

                    paperSelect.add(
                        new Option(
                            "Select Course First",
                            ""
                        )
                    );

                    paperSelect.disabled = true;

                }

                resetExamFormEligibility();

                updateExamFormPreview();

                return;

            }

            loadExamFormPapersByCourse(
                selectedCourse
            );

            updateExamFormPreview();

        };

    //==============================================
    // ONE COURSE ONLY
    //==============================================

    if (courses.length === 1) {

        courseSelect.value =
            courses[0];

        loadExamFormPapersByCourse(
            courses[0]
        );

    } else {

        const paperSelect =
            document.getElementById(
                "examFormPaperSelect"
            );

        if (paperSelect) {

            paperSelect.innerHTML = "";

            paperSelect.add(
                new Option(
                    "Select Course First",
                    ""
                )
            );

            paperSelect.disabled = true;

        }

    }

}
//----------------------------------------------------
// SEARCH STUDENT BY REGISTRATION NUMBER
//----------------------------------------------------

function lookupExamFormStudent() {

    const regInput =
        document.getElementById("examFormRegNo");

    const searchBtn =
        document.getElementById("examFormSearchBtn");

    const paperSelect =
        document.getElementById("examFormPaperSelect");

    const message =
        document.getElementById("examFormEligibilityMessage");

    const regNo =
        regInput ? regInput.value.trim() : "";

    if (!regNo) {
        alert("Please enter Registration Number.");
        return;
    }

    examFormStudentData = null;
    examFormEligible = false;

    resetExamFormPreview();

    const submitSection =
        document.getElementById("examFormSubmitSection");

    if (submitSection) {
        submitSection.style.display = "none";
    }

    if (message) {
        message.textContent = "";
        message.style.display = "none";
    }

    if (paperSelect) {
        paperSelect.innerHTML = "";
        paperSelect.add(
            new Option("Loading papers...", "")
        );
        paperSelect.disabled = true;
    }

    const submitBtn =
        document.getElementById("examFormSubmitBtn");

    if (submitBtn) {
        submitBtn.style.display = "none";
    }

    const downloadOptions =
        document.getElementById("examFormDownloadOptions");

    if (downloadOptions) {
        downloadOptions.style.display = "none";
    }

    const paperDisplay =
        document.getElementById("examFormDisplayPaper");

    if (paperDisplay) {
        paperDisplay.textContent = "--";
    }

    if (searchBtn) {
        searchBtn.disabled = true;
        searchBtn.textContent = "Searching...";
    }

    const url =
        SCRIPT_URL +
        "?action=examFormStudent&regNo=" +
        encodeURIComponent(regNo);

    fetch(url)
        .then(function(res) {

            if (!res.ok) {
                throw new Error(
                    "Server error: " + res.status
                );
            }

            return res.json();
        })

        .then(function(data) {

            if (
                data.status !== "SUCCESS" ||
                !data.student
            ) {
                throw new Error(
                    data.message ||
                    "Student not found."
                );
            }

            examFormStudentData =
                data.student;

            const studentRegNo =
                data.student.regNo || regNo;

            const studentName =
                data.student.name || "";

            /*
             * IMPORTANT
             * Current Apps Script returns:
             *
             * student.paperCourses
             *
             * Example:
             * {
             *   "PGDAM THEORY": "PGDAM",
             *   "PGDAM PRACTICAL": "PGDAM"
             * }
             */

         const coursePapers =
    data.student.coursePapers || {};

const courses =
    Array.isArray(data.student.courses)
        ? data.student.courses
        : [];

// Convert:
// Course -> [Papers]
// into:
// Paper -> Course

const paperCourses = {};

Object.keys(coursePapers).forEach(
    function(courseKey) {

        const paperList =
            Array.isArray(coursePapers[courseKey])
                ? coursePapers[courseKey]
                : [];

        const displayCourse =
            courses.find(function(course) {

                return String(course)
                    .trim()
                    .toUpperCase()
                    ===
                    String(courseKey)
                        .trim()
                        .toUpperCase();

            }) || courseKey;

        paperList.forEach(
            function(paper) {

                if (!paper) return;

                paperCourses[
                    String(paper).trim()
                ] = displayCourse;

            }
        );

    }
);

const papers =
    Array.isArray(data.papers)
        ? data.papers
        : [];

            //========================================
            // STUDENT PHOTO
            //========================================

            const studentPhoto =
                document.getElementById(
                    "examFormStudentPhoto"
                );

            if (studentPhoto) {

                const photoBase =
                    "https://raw.githubusercontent.com/IKONWELFARESOCIETY/ikonquiz/main/";

                const photoName =
                    encodeURIComponent(
                        String(studentRegNo || "").trim()
                    );

                const extensions = [
                    "jpg",
                    "jpeg",
                    "png",
                    "JPG",
                    "JPEG",
                    "PNG"
                ];

                let photoIndex = 0;

                studentPhoto.style.display = "block";

                studentPhoto.onerror = function() {

                    photoIndex++;

                    if (
                        photoIndex <
                        extensions.length
                    ) {

                        this.src =
                            photoBase +
                            photoName +
                            "." +
                            extensions[photoIndex];

                    } else {

                        this.style.display =
                            "none";

                    }
                };

                studentPhoto.onload = function() {

                    this.style.display =
                        "block";

                    const photoSource =
                        this.currentSrc ||
                        this.src;

                    [
                        "previewExamStudentPhoto",
                        "printExamStudentPhoto"
                    ].forEach(function(id) {

                        const target =
                            document.getElementById(id);

                        if (!target) return;

                        target.onload =
                            function() {

                                this.style.display =
                                    "block";

                                if (
                                    id ===
                                    "previewExamStudentPhoto"
                                ) {

                                    const fallback =
                                        document.getElementById(
                                            "previewExamPhotoFallback"
                                        );

                                    if (fallback) {
                                        fallback.style.display =
                                            "none";
                                    }
                                }
                            };

                        target.onerror =
                            function() {

                                this.style.display =
                                    "none";

                                if (
                                    id ===
                                    "previewExamStudentPhoto"
                                ) {

                                    const fallback =
                                        document.getElementById(
                                            "previewExamPhotoFallback"
                                        );

                                    if (fallback) {
                                        fallback.style.display =
                                            "flex";
                                    }
                                }
                            };

                        target.src =
                            photoSource;
                    });
                };

                studentPhoto.src =
                    photoBase +
                    photoName +
                    "." +
                    extensions[0];
            }


            //========================================
            // STUDENT DETAILS
            //========================================

            setExamFormStudentDetails(
                studentRegNo,
                studentName,
                data.student.course || "",
                data.student.billDate,
                data.student.billNo,
                data.student.billAmount
            );


            //========================================
            // SHOW DETAILS
            //========================================

            const detailsBox =
                document.getElementById(
                    "examFormStudentDetails"
                );

            const paperSection =
                document.getElementById(
                    "examFormPaperSection"
                );

            if (detailsBox) {

                detailsBox.classList.remove(
                    "hidden"
                );

                detailsBox.style.removeProperty(
                    "display"
                );
            }

            if (paperSection) {

                paperSection.classList.remove(
                    "hidden"
                );

                paperSection.style.removeProperty(
                    "display"
                );
            }


            //========================================
            // COURSE DROPDOWN
            //========================================

            const courseBox =
                document.getElementById(
                    "examFormDisplayCourse"
                );

            if (!courseBox) {
                throw new Error(
                    "Course field not found."
                );
            }


            // Get unique courses from paperCourses

            const courseMap = {};

            Object.keys(paperCourses).forEach(
                function(paperKey) {

                    const course =
                        String(
                            paperCourses[paperKey] || ""
                        ).trim();

                    if (!course) return;

                    const normalized =
                        course
                            .replace(/\s+/g, " ")
                            .trim()
                            .toUpperCase();

                    if (!courseMap[normalized]) {
                        courseMap[normalized] =
                            course;
                    }
                }
            );


            //========================================
            // CREATE COURSE SELECT
            //========================================

            courseBox.innerHTML = "";

            const courseSelect =
                document.createElement("select");

            courseSelect.id =
                "examFormCourseSelect";

            courseSelect.style.width =
                "100%";

            courseSelect.style.padding =
                "10px";

            courseSelect.style.border =
                "1px solid #cbd5e1";

            courseSelect.style.borderRadius =
                "8px";

            courseSelect.style.background =
                "#fff";

            courseSelect.add(
                new Option(
                    "Select Course",
                    ""
                )
            );


            courses.forEach(function(course) {

                courseSelect.add(
                    new Option(
                        course,
                        course
                    )
                );

            });


            courseBox.appendChild(
                courseSelect
            );


            //========================================
            // PAPER DROPDOWN INITIAL STATE
            //========================================

            if (paperSelect) {

                paperSelect.innerHTML = "";

                paperSelect.add(
                    new Option(
                        "Select Course First",
                        ""
                    )
                );

                paperSelect.disabled =
                    true;
            }


            //========================================
            // COURSE CHANGE
            //========================================

            courseSelect.onchange =
                function() {

                    const selectedCourse =
                        this.value.trim();

                    // Save selected course
                    examFormStudentData
                        .selectedCourse =
                        selectedCourse;

                    examFormStudentData
                        .course =
                        selectedCourse;


                    // Reset paper
                    if (paperSelect) {

                        paperSelect.innerHTML =
                            "";

                        paperSelect.add(
                            new Option(
                                selectedCourse
                                    ? "Select Exam Paper"
                                    : "Select Course First",
                                ""
                            )
                        );

                        paperSelect.disabled =
                            !selectedCourse;
                    }


                    if (!selectedCourse) {

                        resetExamFormEligibility();

                        return;
                    }


                    //================================
                    // FIND PAPERS FOR SELECTED COURSE
                    //================================

                    const selectedPapers = [];

                    Object.keys(
                        paperCourses
                    ).forEach(
                        function(paperKey) {

                            const paperCourse =
                                String(
                                    paperCourses[
                                        paperKey
                                    ] || ""
                                ).trim();

                            if (
                                paperCourse
                                    .replace(/\s+/g, " ")
                                    .trim()
                                    .toUpperCase()
                                ===
                                selectedCourse
                                    .replace(/\s+/g, " ")
                                    .trim()
                                    .toUpperCase()
                            ) {

                                /*
                                 * paperKey is normalized
                                 * so get actual paper
                                 * from data.papers
                                 */

                                let actualPaper = "";

                                papers.forEach(
                                    function(p) {

                                        if (
                                            String(p)
                                                .replace(/\s+/g, " ")
                                                .trim()
                                                .toUpperCase()
                                            ===
                                            String(paperKey)
                                                .replace(/\s+/g, " ")
                                                .trim()
                                                .toUpperCase()
                                        ) {
                                            actualPaper =
                                                String(p);
                                        }
                                    }
                                );

                                if (
                                    actualPaper &&
                                    selectedPapers.indexOf(
                                        actualPaper
                                    ) === -1
                                ) {

                                    selectedPapers.push(
                                        actualPaper
                                    );
                                }
                            }
                        }
                    );


                    //================================
                    // FALLBACK
                    //================================

                    /*
                     * If normalized paper key and
                     * actual paper comparison differs,
                     * use paperCourses keys directly.
                     */

                    if (
                        selectedPapers.length === 0
                    ) {

                        Object.keys(
                            paperCourses
                        ).forEach(
                            function(paperKey) {

                                const paperCourse =
                                    String(
                                        paperCourses[
                                            paperKey
                                        ] || ""
                                    ).trim();

                                if (
                                    paperCourse
                                        .replace(/\s+/g, " ")
                                        .trim()
                                        .toUpperCase()
                                    ===
                                    selectedCourse
                                        .replace(/\s+/g, " ")
                                        .trim()
                                        .toUpperCase()
                                ) {

                                    const foundPaper =
                                        papers.find(
                                            function(p) {

                                                return String(p)
                                                    .trim()
                                                    .toUpperCase()
                                                    .replace(/\s+/g, " ")
                                                    ===
                                                    String(
                                                        paperKey
                                                    )
                                                        .trim()
                                                        .toUpperCase()
                                                        .replace(
                                                            /\s+/g,
                                                            " "
                                                        );
                                            }
                                        );

                                    if (
                                        foundPaper &&
                                        selectedPapers.indexOf(
                                            foundPaper
                                        ) === -1
                                    ) {

                                        selectedPapers.push(
                                            foundPaper
                                        );
                                    }
                                }
                            }
                        );
                    }


                    //================================
                    // POPULATE PAPER DROPDOWN
                    //================================

                    if (paperSelect) {

                        paperSelect.innerHTML =
                            "";

                        paperSelect.add(
                            new Option(
                                selectedPapers.length
                                    ? "Select Exam Paper"
                                    : "No papers assigned for this course",
                                ""
                            )
                        );


                        selectedPapers.forEach(
                            function(paper) {

                                paperSelect.add(
                                    new Option(
                                        paper,
                                        paper
                                    )
                                );

                            }
                        );


                        paperSelect.disabled =
                            selectedPapers.length === 0;
                    }


                    resetExamFormEligibility();

                    updateExamFormPreview();
                };


            //========================================
            // PAPER CHANGE
            //========================================

            if (paperSelect) {

                paperSelect.onchange =
                    function() {

                        resetExamFormEligibility();

                        updateExamFormSelectedPaper();

                        updateExamFormPreview();
                    };
            }


            //========================================
            // MESSAGE
            //========================================

            if (message) {

                message.style.display =
                    "block";

                message.textContent =
                    courses.length > 1
                        ? "Student found. Select your course and examination paper."
                        : "Student found. Select your examination paper and check eligibility.";

                message.style.color =
                    "#166534";

                message.style.background =
                    "#f0fdf4";
            }


            //========================================
            // PREVIEW
            //========================================

            updateExamFormPreview();

        })

        .catch(function(error) {

            console.error(
                "Exam Form Student Lookup Error:",
                error
            );

            examFormStudentData = null;

            setExamFormStudentDetails(
                "",
                "",
                "",
                "",
                "",
                ""
            );

            if (paperSelect) {

                paperSelect.innerHTML = "";

                paperSelect.add(
                    new Option(
                        "Student not found",
                        ""
                    )
                );

                paperSelect.disabled =
                    true;
            }

            const courseBox =
                document.getElementById(
                    "examFormDisplayCourse"
                );

            if (courseBox) {
                courseBox.innerHTML = "--";
            }

            if (paperDisplay) {
                paperDisplay.textContent = "--";
            }

            if (message) {

                message.style.display =
                    "block";

                message.textContent =
                    error.message ||
                    "Unable to find student.";

                message.style.color =
                    "#b91c1c";

                message.style.background =
                    "#fef2f2";
            }

        })

        .finally(function() {

            if (searchBtn) {

                searchBtn.disabled =
                    false;

                searchBtn.textContent =
                    "Search";
            }
        });
}

// Update Paper field shown in Exam Form
function updateExamFormSelectedPaper() {

    const paperSelect = document.getElementById("examFormPaperSelect");
    const paperDisplay = document.getElementById("examFormDisplayPaper");

    if (!paperSelect || !paperDisplay) return;

    const selectedOption = paperSelect.options[paperSelect.selectedIndex];

    paperDisplay.textContent =
        selectedOption && paperSelect.value
            ? selectedOption.text
            : "--";
}

//----------------------------------------------------
// RESET ELIGIBILITY WHEN PAPER CHANGES
//----------------------------------------------------

function resetExamFormEligibility() {

    examFormEligible = false;

    const message = document.getElementById("examFormEligibilityMessage");
    const submitBtn = document.getElementById("examFormSubmitBtn");

 
    const submitSection = document.getElementById("examFormSubmitSection");
    const downloadOptions = document.getElementById("examFormDownloadOptions");

    if (submitSection) {
        submitSection.style.display = "none";
    }

    if (message) {
        message.textContent = "";
        message.style.display = "none";
        message.style.color = "";
        message.style.background = "";
    }

    if (submitBtn) {
        submitBtn.style.display = "none";
        submitBtn.disabled = true;
    }

    if (downloadOptions) {
        downloadOptions.style.display = "none";
    }

    resetExamFormPreview();
    updateExamFormSelectedPaper();
}

//----------------------------------------------------
// CHECK FEE ELIGIBILITY
// COURSE + PAPER BOTH SENT TO APPS SCRIPT
//----------------------------------------------------

function checkExamFormEligibility() {

    const paperSelect =
        document.getElementById(
            "examFormPaperSelect"
        );


    const courseSelect =
        document.getElementById(
            "examFormCourseSelect"
        );


    const checkBtn =
        document.getElementById(
            "examFormCheckBtn"
        );


    const message =
        document.getElementById(
            "examFormEligibilityMessage"
        );


    const submitBtn =
        document.getElementById(
            "examFormSubmitBtn"
        );


    const downloadOptions =
        document.getElementById(
            "examFormDownloadOptions"
        );


    //================================================
    // GET REG NO
    //================================================

    const regNo =
        examFormStudentData
            ? String(
                examFormStudentData.regNo ||
                ""
              ).trim()
            : "";


    //================================================
    // GET COURSE
    //================================================

    const course =
        courseSelect
            ? courseSelect.value.trim()
            : "";


    //================================================
    // GET PAPER
    //================================================

    const paper =
        paperSelect
            ? paperSelect.value.trim()
            : "";


    //================================================
    // VALIDATE STUDENT
    //================================================

    if (
        !examFormStudentData ||
        !regNo
    ) {

        alert(
            "Please search and verify your Registration Number first."
        );

        return;

    }


    //================================================
    // VALIDATE COURSE
    //================================================

    if (!course) {

        alert(
            "Please select a course."
        );

        return;

    }


    //================================================
    // VALIDATE PAPER
    //================================================

    if (!paper) {

        alert(
            "Please select an exam paper."
        );

        return;

    }


    //================================================
    // RESET ELIGIBILITY
    //================================================

    examFormEligible =
        false;


    resetExamFormPreview();


    const submitSection =
        document.getElementById(
            "examFormSubmitSection"
        );


    if (submitSection) {

        submitSection.style.display =
            "none";

    }


    //================================================
    // HIDE DOWNLOAD
    //================================================

    if (downloadOptions) {

        downloadOptions.style.display =
            "none";

    }


    //================================================
    // DISABLE SUBMIT
    //================================================

    if (submitBtn) {

        submitBtn.style.display =
            "none";

        submitBtn.disabled =
            true;

    }


    //================================================
    // CHECKING MESSAGE
    //================================================

    if (message) {

        message.style.display =
            "block";

        message.textContent =
            "Checking fee eligibility...";

        message.style.color =
            "#555";

        message.style.background =
            "#f1f5f9";

    }


    //================================================
    // DISABLE CHECK BUTTON
    //================================================

    if (checkBtn) {

        checkBtn.disabled =
            true;

        checkBtn.textContent =
            "Checking...";

    }


    //================================================
    // SAVE SELECTED COURSE
    //================================================

    examFormStudentData.selectedCourse =
        course;

    examFormStudentData.course =
        course;


    //================================================
    // API URL
    //================================================

    const url =
        SCRIPT_URL +
        "?action=checkExamFormEligibility" +
        "&regNo=" +
        encodeURIComponent(regNo) +
        "&course=" +
        encodeURIComponent(course) +
        "&paper=" +
        encodeURIComponent(paper);


    console.log(
        "Eligibility API URL:",
        url
    );


    //================================================
    // FETCH
    //================================================

    fetch(url)

        .then(function(res) {

            if (!res.ok) {

                throw new Error(
                    "Server error: " +
                    res.status
                );

            }

            return res.json();

        })


        .then(function(data) {

            console.log(
                "Eligibility API Response:",
                data
            );


            const status =
                String(
                    data.status || ""
                )
                    .trim()
                    .toUpperCase();


            //================================================
            // ELIGIBLE
            //================================================

            if (
                status === "ELIGIBLE"
            ) {

                examFormEligible =
                    true;


                const entrySection =
                    document.getElementById(
                        "examFormEntrySection"
                    );


                if (entrySection) {

                    entrySection.style.display =
                        "none";

                }


                const submitSection =
                    document.getElementById(
                        "examFormSubmitSection"
                    );


                const submitButton =
                    document.getElementById(
                        "examFormSubmitBtn"
                    );


                const previewSection =
                    document.getElementById(
                        "examFormPreviewSection"
                    );


                const confirmCheckbox =
                    document.getElementById(
                        "examFormConfirmCheckbox"
                    );


                //============================================
                // SAVE EXACT COURSE + PAPER
                //============================================

                examFormStudentData.selectedCourse =
                    course;

                examFormStudentData.course =
                    course;

                examFormStudentData.selectedPaper =
                    paper;


                //============================================
                // SHOW PREVIEW
                //============================================

                if (previewSection) {

                    previewSection.classList.remove(
                        "hidden"
                    );

                }


                updateExamFormPreview();


                //============================================
                // RESET CONFIRM CHECKBOX
                //============================================

                if (confirmCheckbox) {

                    confirmCheckbox.checked =
                        false;

                }


                //============================================
                // SHOW SUBMIT SECTION
                //============================================

                if (submitSection) {

                    submitSection.style.display =
                        "block";

                }


                //============================================
                // ENABLE SUBMIT AFTER CHECKBOX
                //============================================

                if (submitButton) {

                    submitButton.style.display =
                        "inline-block";

                    submitButton.disabled =
                        true;

                    submitButton.textContent =
                        "Submit Exam Form";

                }


                //============================================
                // SUCCESS MESSAGE
                //============================================

                if (message) {

                    message.style.display =
                        "block";

                    message.textContent =
                        data.message ||
                        "You are eligible to fill this paper's exam form.";

                    message.style.color =
                        "#15803d";

                    message.style.background =
                        "#f0fdf4";

                }


                //============================================
                // SCROLL TO PREVIEW
                //============================================

                if (previewSection) {

                    previewSection.scrollIntoView({

                        behavior:
                            "smooth",

                        block:
                            "start"

                    });

                }

            }


            //================================================
            // NOT ELIGIBLE
            //================================================

            else {

                examFormEligible =
                    false;


                if (message) {

                    message.style.display =
                        "block";


                    message.textContent =
                        data.message ||
                        "You are not eligible for this paper.";


                    message.style.color =
                        status ===
                        "NOT_APPLICABLE"
                            ? "#b45309"
                            : "#b91c1c";


                    message.style.background =
                        status ===
                        "NOT_APPLICABLE"
                            ? "#fffbeb"
                            : "#fef2f2";

                }


                if (downloadOptions) {

                    downloadOptions.style.display =
                        "none";

                }

            }

        })


        //================================================
        // ERROR
        //================================================

        .catch(function(error) {

            console.error(
                "Eligibility Check Error:",
                error
            );


            examFormEligible =
                false;


            if (message) {

                message.style.display =
                    "block";

                message.textContent =
                    "Unable to connect with server. " +
                    error.message;

                message.style.color =
                    "#b91c1c";

                message.style.background =
                    "#fef2f2";

            }


            if (downloadOptions) {

                downloadOptions.style.display =
                    "none";

            }

        })


        //================================================
        // FINALLY
        //================================================

        .finally(function() {

            if (checkBtn) {

                checkBtn.disabled =
                    false;

                checkBtn.textContent =
                    "Check Eligibility";

            }

        });

}
function showExamFormSuccessMessage(title, description, formNo) {

    const successBox = document.getElementById("examFormSuccessMessage");
    const previewSection = document.getElementById("examFormPreviewSection");
    const submitSection = document.getElementById("examFormSubmitSection");
    const message = document.getElementById("examFormEligibilityMessage");
    const downloadOptions = document.getElementById("examFormDownloadOptions");

    if (!successBox) {
        console.error("Exam Form Success Message HTML not found.");
        alert("Submission successful, but success message section is missing.");
        return;
    }

    // Hide preview and submit controls
    if (previewSection) {
        previewSection.classList.add("hidden");
        previewSection.style.setProperty("display", "none", "important");
    }

    if (submitSection) {
        submitSection.style.setProperty("display", "none", "important");
    }

    if (message) {
        message.style.setProperty("display", "none", "important");
    }

    // Use the existing HTML success card
    const heading = successBox.querySelector("h2");
    const descriptionText = successBox.querySelector("p");
    const formNumber = document.getElementById("examFormSuccessNumber");

    if (heading) {
        heading.textContent = title;
    }

    if (descriptionText) {
        descriptionText.textContent = description;
    }

    if (formNumber) {
        formNumber.textContent = formNo || "Not available";
    }

    // Show professional success card
    successBox.classList.remove("hidden");
    successBox.style.setProperty("display", "block", "important");

    // Show download buttons
    if (downloadOptions) {
        downloadOptions.classList.remove("hidden");
        downloadOptions.style.setProperty("display", "block", "important");
    }

    successBox.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}
//----------------------------------------------------
// SUBMIT EXAM FORM - CONNECTED TO APPS SCRIPT
// Prevents duplicate clicks and handles existing submissions
//----------------------------------------------------

async function submitExamForm() {

    const submitBtn = document.getElementById("examFormSubmitBtn");
    const downloadOptions = document.getElementById("examFormDownloadOptions");
    const paperSelect = document.getElementById("examFormPaperSelect");
    const message = document.getElementById("examFormEligibilityMessage");

    // Hide preview and show download section after submission
    function showDownloadAfterSubmission() {

        // Preview section hide
        const previewSection = document.querySelector(
            "#examFormPreviewSection, #examFormPreview, #examFormPreviewContainer"
        );

        if (previewSection) {
            previewSection.classList.add("hidden");
            previewSection.style.setProperty("display", "none", "important");
        }

        // Download options show
        if (downloadOptions) {
            downloadOptions.classList.remove("hidden");
            downloadOptions.style.setProperty("display", "block", "important");
        }
    }
function showExamFormSubmissionNotice(type, formNo) {
    if (!downloadOptions) return;

    let notice = document.getElementById("examFormSubmissionNotice");

    if (!notice) {
        notice = document.createElement("div");
        notice.id = "examFormSubmissionNotice";
        downloadOptions.insertBefore(notice, downloadOptions.firstChild);
    }

    const isSuccess = type === "success";

    notice.style.cssText = `
        display: block;
        width: 100%;
        box-sizing: border-box;
        padding: 20px 24px;
        margin: 0 0 18px 0;
        border-radius: 12px;
        border: 1px solid ${isSuccess ? "#86efac" : "#fcd34d"};
        background: ${isSuccess ? "#f0fdf4" : "#fffbeb"};
        color: ${isSuccess ? "#166534" : "#92400e"};
        font-family: Arial, sans-serif;
        text-align: center;
    `;

    notice.innerHTML = `
        <div style="font-size:30px; margin-bottom:8px;">
            ${isSuccess ? "&#10004;" : "&#9432;"}
        </div>
        <div style="font-size:20px; font-weight:700; margin-bottom:8px;">
            ${isSuccess ? "Exam Form Submitted Successfully!" : "Exam Form Already Submitted"}
        </div>
        <div style="font-size:14px; line-height:1.6;">
            ${isSuccess
                ? "Your exam form has been received successfully. Please keep your Form Number for future reference."
                : "Our records show that your exam form has already been submitted. You can download your documents below."}
        </div>
        <div style="font-size:16px; font-weight:700; margin-top:12px;">
            Form No: ${formNo || "Not available"}
        </div>
        <div style="font-size:13px; margin-top:8px;">
            You can now download your Exam Form and Hall Ticket.
        </div>
    `;
}
    // Prevent rapid double-clicks on the same page
    if (window.__ikonExamFormSubmitting) {
        return;
    }

    // 1. BASIC VALIDATION

    if (!examFormStudentData) {
        alert("Please search student details first.");
        return;
    }

    if (!paperSelect || !paperSelect.value) {
        alert("Please select an exam paper.");
        return;
    }

    if (!examFormEligible) {
        alert("Please check eligibility first.");
        return;
    }

    const confirmCheckbox = document.getElementById("examFormConfirmCheckbox");

    if (!confirmCheckbox || !confirmCheckbox.checked) {
        alert("Please confirm that you have checked your exam form details.");
        return;
    }

    const currentPaper = String(paperSelect.value).trim();
    const eligiblePaper = String(
        examFormStudentData.selectedPaper || ""
    ).trim();

    if (currentPaper !== eligiblePaper) {
        alert("Paper changed. Please check eligibility again.");
        return;
    }

    const selectedPaper = currentPaper;
    const selectedRegNo = String(examFormStudentData.regNo || "").trim();

    if (!selectedRegNo || !selectedPaper) {
        alert("Registration Number or Paper is missing.");
        return;
    }

    // 2. LOCK SUBMIT BUTTON

    window.__ikonExamFormSubmitting = true;

    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Submitting...";
    }

    if (message) {
        message.style.display = "block";
        message.style.color = "#1d4ed8";
        message.style.background = "#eff6ff";
        message.textContent = "Submitting your exam form. Please wait...";
    }

    try {

        // 3. SEND DATA TO APPS SCRIPT

        const response = await fetch(SCRIPT_URL, {
            method: "POST",
            headers: {
                "Content-Type": "text/plain;charset=utf-8"
            },
            body: JSON.stringify({
                action: "submitExamForm",
                regNo: selectedRegNo,
                paper: selectedPaper
            })
        });

        const responseText = await response.text();

        let data;

        try {
            data = JSON.parse(responseText);
        } catch (parseError) {
            throw new Error(
                "Server returned an invalid response: " +
                responseText.substring(0, 150)
            );
        }

        console.log("Exam Form Submission Response:", data);

        const status = String(data.status || "")
            .trim()
            .toUpperCase();

        // 4. SUCCESSFUL SUBMISSION

        if (status === "SUCCESS") {

            examFormStudentData.selectedPaper = selectedPaper;
           // Save original submission date returned by Apps Script
examFormStudentData.submittedOn = data.submissionDate || "";
            examFormStudentData.formNo = data.formNo || "";
            const successFormNumber = document.getElementById("successFormNumber");

if (successFormNumber) {
    successFormNumber.textContent = data.formNo || "Not available";
}

            // Hide preview and show download buttons
            showDownloadAfterSubmission();

            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.style.display = "none";
            }

           showExamFormSuccessMessage(
    "Exam Form Submitted Successfully!",
    "Your examination form has been submitted successfully. Your submission has been recorded. You can now download your exam form and hall ticket.",
    data.formNo || ""
);
            return;
        }

        // 5. FORM ALREADY SUBMITTED

        if (status === "ALREADY_SUBMITTED") {

            examFormStudentData.selectedPaper = selectedPaper;
            examFormStudentData.formNo = data.formNo || "";
            // Preserve the original submission date from Form Record
examFormStudentData.submittedOn = data.submissionDate || "";

            // Hide preview and show download buttons
            showDownloadAfterSubmission();

            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.style.display = "none";
            }

            showExamFormSuccessMessage(
    "Exam Form Already Submitted",
    "Our records show that your examination form has already been submitted. You can download your available documents below.",
    data.formNo || ""
);

            return;
        }

        // 6. OTHER SERVER ERRORS

        throw new Error(
            data.message ||
            data.status ||
            "Exam form submission failed."
        );

    } catch (error) {

        console.error("Exam Form Submission Error:", error);

        if (message) {
            message.style.display = "block";
            message.style.color = "#b91c1c";
            message.style.background = "#fef2f2";
            message.textContent = "Submission failed: " + error.message;
        } else {
            alert("Submission failed: " + error.message);
        }

    } finally {

        window.__ikonExamFormSubmitting = false;

        if (submitBtn && submitBtn.style.display !== "none") {
            submitBtn.disabled = false;
            submitBtn.textContent = "Submit Exam Form";
        }
    }
}
function setExamFormStudentDetails(
    regNo,
    name,
    course,
    billDate = "",
    billNo = "",
    billAmount = ""
) {
    const fields = {
        examFormDisplayRegNo: regNo,
        examFormDisplayName: name,
        examFormDisplayCourse: course,
        examFormDisplayBillDate: billDate,
        examFormDisplayBillNo: billNo,
        examFormDisplayBillAmount: billAmount
    };

    Object.keys(fields).forEach(function(id) {
        const element = document.getElementById(id);

        if (element) {
            element.textContent = fields[id] || "--";
        }
    });
}
function updateExamFormSelectedPaper() {
  const paperSelect = document.getElementById("examFormPaperSelect");
  const paperDisplay = document.getElementById("examFormDisplayPaper");

  if (paperSelect && paperDisplay) {
    paperDisplay.textContent =
      paperSelect.options[paperSelect.selectedIndex]?.text || "--";
  }
}
//====================================================
// EXAM FORM HALL TICKET BUTTON
// CALL EXISTING HALL TICKET DESIGN + PDF
//====================================================

function downloadExamHallTicket() {

    if (!examFormStudentData || !examFormEligible) {
        alert("Please check eligibility first.");
        return;
    }
    // Hall Ticket is allowed only after successful form submission
if (
    !examFormStudentData.formNo ||
    !String(examFormStudentData.formNo).trim()
) {
    alert("Please submit your Exam Form first. Hall Ticket download is locked.");
    return;
}

    const paperSelect =
        document.getElementById("examFormPaperSelect");

    const selectedPaper =
        paperSelect ? paperSelect.value.trim() : "";

    const regNo =
        String(examFormStudentData.regNo || "")
            .trim()
            .toUpperCase();

    if (!regNo) {
        alert("Student Registration Number not found.");
        return;
    }

    if (!selectedPaper) {
        alert("Please select an exam paper.");
        return;
    }

    // Save selected paper for Exam Form data
    examFormStudentData.selectedPaper = selectedPaper;

    // Load existing Hall Ticket design and download its PDF
    loadSelectedHallTicket(
        true,
        regNo,
        selectedPaper
    );
}
// =====================================================
// IKON EXAM FORM — DOWNLOAD / PRINT ONLY
// A4 + BIG STAMP + PHOTO + FULL WIDTH TABLE
// =====================================================

async function downloadExamFormPDF() {

    if (!examFormStudentData) {
        alert("Please search student details first.");
        return;
    }

    const formNo = String(
        examFormStudentData.formNo || ""
    ).trim();

    if (!formNo) {
        alert(
            "Please submit your Exam Form first. PDF download is locked."
        );
        return;
    }

    const paperSelect = document.getElementById(
        "examFormPaperSelect"
    );

    const selectedPaper = paperSelect
        ? String(paperSelect.value || "").trim()
        : "";

    if (!selectedPaper) {
        alert("Please select an examination paper.");
        return;
    }

    const sourceArea = document.getElementById(
        "examFormPrintArea"
    );

    if (!sourceArea) {
        alert("Exam Form print template not found.");
        return;
    }

    const printClone = sourceArea.cloneNode(true);
    printClone.id = "examFormPrintArea";

    Object.assign(printClone.style, {
        display: "block",
        visibility: "visible",
        position: "relative",
        width: "100%",
        maxWidth: "100%",
        boxSizing: "border-box",
        margin: "0",
        padding: "2.5mm"
    });

    // -----------------------------------------
    // STUDENT DETAILS
    // -----------------------------------------

    function setPrintValue(id, value) {
        const element = printClone.querySelector("#" + id);

        if (element) {
            element.textContent =
                value !== undefined &&
                value !== null &&
                String(value).trim() !== ""
                    ? String(value)
                    : "—";
        }
    }

    setPrintValue("printExamFormNo", formNo);
    setPrintValue("printExamRegNo", examFormStudentData.regNo);
    setPrintValue("printExamStudentName", examFormStudentData.name);
    setPrintValue("printExamCourse", examFormStudentData.course);
    setPrintValue("printExamPaper", selectedPaper);
    setPrintValue("printExamBillDate", examFormStudentData.billDate);
    setPrintValue(
        "printExamSubmitDate",
        examFormStudentData.submittedOn || "—"
    );
    setPrintValue("printExamBillNo", examFormStudentData.billNo);
    setPrintValue(
        "printExamBillAmount",
        examFormStudentData.billAmount
    );

    // -----------------------------------------
    // PHOTO: HEADER KE RIGHT SIDE
    // -----------------------------------------

    const header = printClone.querySelector(
        ".exam-print-header"
    );

    const logo = printClone.querySelector(
        ".exam-print-logo"
    );

    const photoWrap = printClone.querySelector(
        ".exam-print-student-photo-wrap"
    );

    const photo = printClone.querySelector(
        ".exam-print-student-photo, #examFormStudentPhoto"
    );

    if (header) {
        header.style.setProperty(
            "position", "relative", "important"
        );

        header.style.setProperty(
            "min-height", "40mm", "important"
        );

        if (photoWrap) {
            header.appendChild(photoWrap);

            const photoWrapStyles = {
                position: "absolute",
                top: "5mm",
                right: "2mm",
                width: "28mm",
                minHeight: "34mm",
                display: "block",
                visibility: "visible",
                textAlign: "center",
                zIndex: "5"
            };

            Object.entries(photoWrapStyles).forEach(
                ([key, value]) => {
                    photoWrap.style.setProperty(
                        key.replace(/[A-Z]/g, m => "-" + m.toLowerCase()),
                        value,
                        "important"
                    );
                }
            );
        }
    }

    if (photo) {
        photo.loading = "eager";

        const photoStyles = {
            display: "inline-block",
            visibility: "visible",
            width: "28mm",
            height: "34mm",
            maxWidth: "28mm",
            objectFit: "cover",
            objectPosition: "center",
            border: "1px solid #64748b",
            background: "#ffffff"
        };

        Object.entries(photoStyles).forEach(
            ([key, value]) => {
                photo.style.setProperty(
                    key.replace(/[A-Z]/g, m => "-" + m.toLowerCase()),
                    value,
                    "important"
                );
            }
        );
    }

    if (header && logo) {
        logo.remove();
        header.insertBefore(logo, header.firstChild);
    }

    // -----------------------------------------
    // IMAGE SOURCES
    // -----------------------------------------

    const originalImages = Array.from(
        sourceArea.querySelectorAll("img")
    );

    const copiedImages = Array.from(
        printClone.querySelectorAll("img")
    );

    copiedImages.forEach((img, index) => {
        const original = originalImages[index];

        img.removeAttribute("srcset");
        img.removeAttribute("sizes");
        img.loading = "eager";
        img.decoding = "sync";

        if (original) {
            const src =
                original.currentSrc ||
                original.getAttribute("src") ||
                original.src ||
                original.getAttribute("data-src") ||
                original.getAttribute("data-original");

            if (src) img.src = src;
        }

        const rawSrc =
            img.getAttribute("src") ||
            img.getAttribute("data-src");

        if (
            rawSrc &&
            !/^(data:|blob:|https?:\/\/)/i.test(rawSrc)
        ) {
            try {
                img.src = new URL(
                    rawSrc,
                    window.location.href
                ).href;
            } catch (error) {
                console.warn("Print image URL error:", error);
            }
        }
    });

    // -----------------------------------------
    // BIGGER STAMP
    // -----------------------------------------

    printClone.querySelectorAll(
        ".exam-issued-by-image"
    ).forEach(stamp => {
      
const styles = {
    display: "block",
    visibility: "visible",
    width: "65mm",
    maxWidth: "65mm",
    height: "25mm",
    objectFit: "contain",
    objectPosition: "center",
    margin: "0 auto"
};


        Object.entries(styles).forEach(([key, value]) => {
            stamp.style.setProperty(
                key.replace(/[A-Z]/g, m => "-" + m.toLowerCase()),
                value,
                "important"
            );
        });
    });

    // -----------------------------------------
    // WATERMARK
    // -----------------------------------------

    const watermark = document.createElement("img");
    watermark.className = "exam-print-watermark";
    watermark.alt = "";
    watermark.setAttribute("aria-hidden", "true");
    watermark.src =
        "https://raw.githubusercontent.com/IKONWELFARESOCIETY/ikonquiz/main/ikon.jpg";

    printClone.insertBefore(
        watermark,
        printClone.firstChild
    );

    // -----------------------------------------
    // OPEN PRINT WINDOW
    // -----------------------------------------

    const printWindow = window.open(
        "",
        "_blank",
        "width=1000,height=800"
    );

    if (!printWindow) {
        alert(
            "Please allow pop-ups for this website to download the Exam Form."
        );
        return;
    }

    // -----------------------------------------
    // A4 PRINT CSS
    // -----------------------------------------

    const printStyles = `
        * {
            box-sizing: border-box !important;
        }

        @page {
            size: A4 portrait;
            margin: 6mm 8mm;
        }

        html, body {
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #172033 !important;
            font-family: Arial, Helvetica, sans-serif !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
        }

        .exam-form-print {
            position: relative !important;
            isolation: isolate !important;
            display: block !important;
            width: 100% !important;
            max-width: 100% !important;
            min-width: 0 !important;
            height: auto !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 2mm !important;
            overflow: visible !important;
            border: 1px solid #9fb3d1 !important;
            background: #ffffff !important;
            font-size: 10px !important;
            line-height: 1.15 !important;
            box-shadow: none !important;
        }

     
.exam-print-form-no {
    width: 100% !important;
    margin: 0 0 1mm !important;
    text-align: right !important;
    font-size: 15px !important;
}

.exam-print-form-no strong {
    display: inline-block !important;
    min-width: 65mm !important;
    padding: 2mm 3mm !important;
    border: 1px solid #8094b3 !important;
    background: #f7faff !important;
    text-align: center !important;
    font-size: 14px !important;
    font-weight: 700 !important;
}

        /* HEADER */
        .exam-print-header {
            position: relative !important;
            display: block !important;
            width: 100% !important;
            min-height: 40mm !important;
            margin: 0 0 1.5mm !important;
            padding: 0 0 1.5mm !important;
            text-align: center !important;
            border-bottom: 1.5px solid #1747c8 !important;
        }

        .exam-print-logo {
            display: block !important;
            width: 43mm !important;
            height: 15mm !important;
            max-width: 43mm !important;
            margin: 0 auto 0.5mm !important;
            object-fit: contain !important;
            object-position: center !important;
        }

        .exam-print-header h1 {
            margin: 0 !important;
            color: #1747c8 !important;
            font-size: 17px !important;
            font-weight: 800 !important;
            line-height: 1.1 !important;
            text-align: center !important;
        }

        .exam-print-tagline {
            margin: 0.5mm 0 !important;
            color: #475569 !important;
            font-size: 8.5px !important;
            text-align: center !important;
        }

        .exam-print-header h2 {
            margin: 0.8mm 0 0 !important;
            color: #1747c8 !important;
            font-size: 12px !important;
            text-align: center !important;
        }

        /* WATERMARK */
        .exam-print-watermark {
            position: absolute !important;
            z-index: 0 !important;
            top: 50% !important;
            left: 50% !important;
            width: 82mm !important;
            height: 82mm !important;
            max-width: none !important;
            object-fit: contain !important;
            opacity: 0.05 !important;
            transform: translate(-50%, -50%) !important;
            pointer-events: none !important;
        }

        .exam-form-print > :not(.exam-print-watermark) {
            position: relative !important;
            z-index: 1 !important;
        }

        /* SECTIONS */
        .exam-print-section {
            display: block !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 1mm 0 0 !important;
            padding: 0 !important;
        }

        .exam-print-section h3 {
            margin: 0 0 1mm !important;
            padding: 1mm 1.5mm !important;
            background: #edf3ff !important;
            border-left: 3px solid #1747c8 !important;
            color: #1747c8 !important;
            font-size: 10px !important;
            line-height: 1.1 !important;
        }

        /* PHOTO */
        .exam-print-student-photo-wrap {
            position: absolute !important;
            top: 5mm !important;
            right: 2mm !important;
            display: block !important;
            width: 28mm !important;
            min-height: 34mm !important;
            text-align: center !important;
            z-index: 5 !important;
        }

        .exam-print-student-photo {
            display: inline-block !important;
            width: 28mm !important;
            height: 34mm !important;
            max-width: 28mm !important;
            object-fit: cover !important;
            object-position: center !important;
            border: 1px solid #64748b !important;
            background: #ffffff !important;
        }

        /* FULL WIDTH DETAILS TABLE */
        .exam-print-table {
            display: table !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            border-collapse: collapse !important;
            table-layout: fixed !important;
            font-size: 13px !important;
        }

        .exam-print-table tr {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
        }

        .exam-print-table th,
        .exam-print-table td {
            border: 1px solid #aebbd0 !important;
            padding: 1mm 1.5mm !important;
            color: #172033 !important;
            font-size: 13px !important;
            line-height: 1.15 !important;
            text-align: left !important;
            vertical-align: middle !important;
            overflow-wrap: anywhere !important;
        }

        .exam-print-table th {
            width: 34% !important;
            background: #f4f7fc !important;
            font-weight: 700 !important;
        }

        .exam-print-table td {
            font-weight: 500 !important;
        }

     
        /* GUIDELINES — BIGGER FONT + BETTER SPACING */
        .exam-print-section ol,
        .exam-print-section ul {
            margin: 1.5mm 0 !important;
            padding-left: 6mm !important;
        }

        .exam-print-section li {
            margin: 0.8mm 0 !important;
            padding: 0 !important;
            font-size: 12px !important;
            line-height: 1.35 !important;
            break-inside: avoid !important;
            page-break-inside: avoid !important;
        }

        /* GUIDELINES AND SECTION HEADINGS */
        .exam-print-section h3 {
            margin: 0 0 1.5mm !important;
            padding: 1.5mm 2mm !important;
            background: #edf3ff !important;
            border-left: 3px solid #1747c8 !important;
            color: #1747c8 !important;
            font-size: 12px !important;
            line-height: 1.2 !important;
        }

        /* FEE PAYMENT ELIGIBILITY CRITERIA */
        .exam-fee-criteria {
            display: block !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 2mm 0 !important;
            padding: 2mm 2.5mm !important;
            background: #f5f8ff !important;
            border: 1px solid #b9cdec !important;
            border-left: 3px solid #1455c0 !important;
            color: #24344d !important;
            font-size: 11px !important;
            line-height: 1.3 !important;
        }

        .exam-fee-criteria h3 {
            margin: 0 0 1.5mm !important;
            padding: 0 0 1mm !important;
            background: transparent !important;
            color: #1249a8 !important;
            font-size: 12px !important;
            line-height: 1.2 !important;
        }

        .exam-fee-criteria .fee-criteria-note {
            margin: 1mm 0 !important;
            padding: 1mm 1.5mm !important;
            background: #ffffff !important;
            border: 1px solid #dce8f8 !important;
            color: #334155 !important;
            font-size: 10px !important;
            line-height: 1.3 !important;
        }

        .exam-fee-criteria .fee-criteria-list {
            margin: 1mm 0 !important;
            padding-left: 6mm !important;
        }

        .exam-fee-criteria .fee-criteria-list li {
            margin: 0.8mm 0 !important;
            font-size: 11px !important;
            line-height: 1.3 !important;
            break-inside: avoid !important;
            page-break-inside: avoid !important;
        }


        /* SIGNATURE AREA */
        .exam-print-signatures {
            display: flex !important;
            flex-direction: row !important;
            justify-content: space-between !important;
            align-items: flex-start !important;
            gap: 8mm !important;
            width: 100% !important;
            margin: 1.5mm 0 0 !important;
            padding: 0 !important;
            break-inside: avoid !important;
            page-break-inside: avoid !important;
        }

      .exam-print-signatures > .exam-sign-box {
    position: relative !important;
    display: block !important;
    flex: 1 1 0 !important;
    width: 50% !important;
    min-width: 0 !important;
    height: 40mm !important;
    min-height: 40mm !important;
    margin: 0 !important;
    padding: 0 !important;
    text-align: center !important;
}

       .exam-print-signatures > .exam-sign-box > .exam-sign-space {
    position: absolute !important;
    top: 31mm !important;
    left: 0 !important;
    display: block !important;
    width: 100% !important;
    height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    border: 0 !important;
    border-bottom: 1px solid #334155 !important;
}

.exam-print-signatures > .exam-sign-box > p {
    position: absolute !important;
    top: 32mm !important;
    left: 0 !important;
    width: 100% !important;
    margin: 0 !important;
    padding: 0 !important;
    color: #172033 !important;
    font-size: 8.5px !important;
    line-height: 1.15 !important;
    text-align: center !important;
}

      

.exam-print-signatures .exam-issued-by-image {
    position: absolute !important;
    top: 4mm !important;
    left: 50% !important;
    display: block !important;
    width: 65mm !important;
    max-width: 65mm !important;
    height: 25mm !important;
    margin: 0 !important;
    padding: 0 !important;
    object-fit: contain !important;
    object-position: center !important;
    transform: translateX(-50%) !important;
}

      .exam-print-signatures .exam-authorized-box > strong {
    position: absolute !important;
    top: 34mm !important;
    left: 0 !important;
    display: block !important;
    width: 100% !important;
    margin: 0 !important;
    padding: 0 !important;
    color: #172033 !important;
    font-size: 8.5px !important;
    line-height: 1.1 !important;
    text-align: center !important;
}

.exam-print-signatures .exam-authorized-box > span {
    position: absolute !important;
    top: 36mm !important;
    left: 0 !important;
    display: block !important;
    width: 100% !important;
    margin: 0 !important;
    padding: 0 !important;
    color: #475569 !important;
    font-size: 7.5px !important;
    line-height: 1.1 !important;
    text-align: center !important;
}
        /* FOOTER */
        .exam-print-footer {
            width: 100% !important;
            margin: 1mm 0 0 !important;
            padding: 1mm 0 0 !important;
            border-top: 1px solid #cbd2df !important;
            color: #555 !important;
            font-size: 7.5px !important;
            line-height: 1.1 !important;
            text-align: center !important;
            break-inside: avoid !important;
            page-break-inside: avoid !important;
        }

        .exam-print-footer p {
            margin: 0.3mm 0 !important;
            font-size: 7.5px !important;
            line-height: 1.1 !important;
        }

        @media print {
            html, body {
                width: 100% !important;
                margin: 0 !important;
                padding: 0 !important;
                overflow: visible !important;
            }

            .exam-form-print {
                width: 100% !important;
                max-width: 100% !important;
                height: auto !important;
                min-height: 0 !important;
                margin: 0 !important;
                padding: 2mm !important;
                overflow: visible !important;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
            }
        }
    `;

    // -----------------------------------------
    // WRITE PRINT DOCUMENT
    // -----------------------------------------

    printWindow.document.open();

    printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta
                name="viewport"
                content="width=device-width, initial-scale=1.0"
            >
            <title>IKON Exam Form - ${formNo}</title>
            <style>${printStyles}</style>
        </head>
        <body>
            ${printClone.outerHTML}
        </body>
        </html>
    `);

    printWindow.document.close();

    // -----------------------------------------
    // WAIT FOR IMAGES THEN PRINT
    // -----------------------------------------

    function startPrintWhenReady() {
        const images = Array.from(
            printWindow.document.images
        );

        const imagePromises = images.map(img => {
            if (img.complete) {
                return Promise.resolve();
            }

            return new Promise(resolve => {
                img.onload = resolve;
                img.onerror = resolve;
                printWindow.setTimeout(resolve, 5000);
            });
        });

        Promise.all(imagePromises).then(() => {
            printWindow.focus();

            printWindow.setTimeout(() => {
                printWindow.print();
            }, 700);
        });
    }

    if (printWindow.document.readyState === "complete") {
        startPrintWhenReady();
    } else {
        printWindow.onload = startPrintWhenReady;
    }
}
function updateExamFormPreview() {
    const previewSection = document.getElementById("examFormPreviewSection");

    if (!examFormStudentData) {
        if (previewSection) previewSection.classList.add("hidden");
        return;
    }

    const paperSelect = document.getElementById("examFormPaperSelect");
    const selectedPaper = paperSelect ? paperSelect.value.trim() : "";

    const previewFields = {
        previewExamRegNo: examFormStudentData.regNo || "--",
        previewExamStudentName: examFormStudentData.name || "--",
        previewExamCourse: examFormStudentData.course || "--",
        previewExamPaper: selectedPaper || "--",
        previewExamBillNo: examFormStudentData.billNo || "--",
        previewExamBillAmount: examFormStudentData.billAmount || "--"
    };

    Object.keys(previewFields).forEach(function(id) {
        const element = document.getElementById(id);

        if (element) {
            element.textContent = previewFields[id];
        }
    });

    // Keep preview photo synchronized with the loaded student photo.
    const sourcePhoto = document.getElementById("examFormStudentPhoto");
    const previewPhoto = document.getElementById("previewExamStudentPhoto");
    const fallback = document.getElementById("previewExamPhotoFallback");

    if (
        sourcePhoto &&
        previewPhoto &&
        sourcePhoto.src &&
        sourcePhoto.style.display !== "none"
    ) {
        previewPhoto.onload = function() {
            previewPhoto.style.display = "block";
            if (fallback) fallback.style.display = "none";
        };

        previewPhoto.onerror = function() {
            previewPhoto.style.display = "none";
            if (fallback) fallback.style.display = "flex";
        };

        previewPhoto.src = sourcePhoto.currentSrc || sourcePhoto.src;
    }
}


function toggleExamFormSubmitButton() {
    const checkbox = document.getElementById("examFormConfirmCheckbox");
    const submitBtn = document.getElementById("examFormSubmitBtn");

    if (!checkbox || !submitBtn) return;

    submitBtn.disabled = !(
        checkbox.checked &&
        examFormEligible
    );
}


function resetExamFormPreview() {
    const previewSection = document.getElementById("examFormPreviewSection");
    const checkbox = document.getElementById("examFormConfirmCheckbox");
    const submitBtn = document.getElementById("examFormSubmitBtn");

    if (previewSection) {
        previewSection.classList.add("hidden");
    }

    if (checkbox) {
        checkbox.checked = false;
    }

    if (submitBtn) {
        submitBtn.disabled = true;
    }
}
// Initial page state: hide Exam Form, keep login visible
function initializeExamFormVisibility() {
    const examFormPage = document.getElementById("examFormPage");

    if (examFormPage) {
        examFormPage.classList.add("hidden");
        examFormPage.style.setProperty("display", "none", "important");
    }
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeExamFormVisibility
    );
} else {
    initializeExamFormVisibility();
}
function backToExamFormEdit() {
    const previewSection =
        document.getElementById("examFormPreviewSection");

    const submitSection =
        document.getElementById("examFormSubmitSection");

    const submitBtn =
        document.getElementById("examFormSubmitBtn");

    const checkbox =
        document.getElementById("examFormConfirmCheckbox");

    if (previewSection) {
        previewSection.classList.add("hidden");
    }
const entrySection = document.getElementById("examFormEntrySection");

if (entrySection) {
    entrySection.style.display = "block";
}
    if (submitSection) {
        submitSection.style.display = "none";
    }

    if (submitBtn) {
        submitBtn.disabled = true;
    }

    if (checkbox) {
        checkbox.checked = false;
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
}
/* =========================================================
   FINAL FIX
   VIEW RESULT + MOCK TEST NAVIGATION
   DO NOT REMOVE
========================================================= */

(function () {

    /* -----------------------------------------
       COMMON PAGE HIDE FUNCTION
    ----------------------------------------- */

    function hidePage(id) {

        const el = document.getElementById(id);

        if (!el) return;

        el.classList.add("hidden");

        el.style.setProperty(
            "display",
            "none",
            "important"
        );

        el.style.visibility = "hidden";
        el.style.opacity = "0";
        el.style.pointerEvents = "none";
    }


    /* -----------------------------------------
       COMMON PAGE SHOW FUNCTION
    ----------------------------------------- */

    function showPage(id, displayType) {

        const el = document.getElementById(id);

        if (!el) return null;

        el.classList.remove("hidden");

        el.style.setProperty(
            "display",
            displayType || "block",
            "important"
        );

        el.style.visibility = "visible";
        el.style.opacity = "1";
        el.style.pointerEvents = "auto";

        return el;
    }


    /* -----------------------------------------
       ALL OTHER PAGES
    ----------------------------------------- */

    function hideAllForNavigation() {

        const pages = [

            "loginPage",
            "examFormPage",

            "mockTestModal",
            "mockTestPage",

            "resultVerifyPage",
            "studentResultPage",

            "examTypePage",
            "theoryPaperPage",
            "practicalPaperPage",

            "practicalPage",
            "verificationPage",
            "practicalVerificationPage",

            "instructionPage",
            "waitingPage",
            "testPage",
            "successPage",

            "hallTicketVerifyPage",
            "hallTicketPage",

            "marksheetPage"
        ];

        pages.forEach(hidePage);
    }


    /* =================================================
       VIEW RESULT
       ================================================= */

    window.openResultVerifyPage = function (event) {

        if (event) {

            event.preventDefault();
            event.stopPropagation();

        }

        console.log(
            "FINAL FIX: OPEN VIEW RESULT"
        );


        /* Hide everything first */

        hideAllForNavigation();


        /* Show ONLY result verification page */

        const resultPage =
            showPage(
                "resultVerifyPage",
                "block"
            );


        if (!resultPage) {

            console.error(
                "ERROR: resultVerifyPage not found in HTML"
            );

            return;

        }


        /* Reset verification input */

        const input =
            document.getElementById(
                "resultStudentID"
            );

        if (input) {

            input.value = "";

        }


        /* Reset old result data if function exists */

        try {

            if (
                typeof clearStudentResultTable ===
                "function"
            ) {

                clearStudentResultTable();

            }

        } catch (error) {

            console.log(
                "Result reset skipped:",
                error
            );

        }


        /* Make sure page is visible */

        resultPage.classList.remove(
            "hidden"
        );

        resultPage.style.setProperty(
            "display",
            "block",
            "important"
        );

        resultPage.style.visibility =
            "visible";

        resultPage.style.opacity =
            "1";

        resultPage.style.pointerEvents =
            "auto";

        resultPage.style.position =
            "relative";

        resultPage.style.zIndex =
            "100";


        window.scrollTo({
            top: 0,
            behavior: "instant"
        });


        console.log(
            "FINAL FIX: RESULT PAGE OPENED"
        );

    };


    /* =================================================
       MOCK TEST MODAL
       ================================================= */

    window.openMockTestModal = function (event) {

        if (event) {

            event.preventDefault();
            event.stopPropagation();

        }

        console.log(
            "FINAL FIX: OPEN MOCK TEST"
        );


        /* Hide everything */

        hideAllForNavigation();


        /* Show Mock Test Modal */

        const modal =
            showPage(
                "mockTestModal",
                "flex"
            );


        if (!modal) {

            console.error(
                "ERROR: mockTestModal not found in HTML"
            );

            return;

        }


        /* Force modal visible */

        modal.classList.remove(
            "hidden"
        );

        modal.style.setProperty(
            "display",
            "flex",
            "important"
        );

        modal.style.visibility =
            "visible";

        modal.style.opacity =
            "1";

        modal.style.pointerEvents =
            "auto";

        modal.style.position =
            "fixed";

        modal.style.inset =
            "0";

        modal.style.zIndex =
            "999999";


        window.scrollTo({
            top: 0,
            behavior: "instant"
        });


        console.log(
            "FINAL FIX: MOCK MODAL OPENED"
        );

    };


    /* =================================================
       CLOSE MOCK MODAL
       ================================================= */

    window.closeMockTestModal = function () {

        console.log(
            "FINAL FIX: CLOSE MOCK MODAL"
        );


        hidePage(
            "mockTestModal"
        );


        hidePage(
            "mockTestPage"
        );


        /* Return to login */

        const loginPage =
            showPage(
                "loginPage",
                "flex"
            );


        if (loginPage) {

            loginPage.style.minHeight =
                "calc(100vh - 220px)";

        }


        window.scrollTo({
            top: 0,
            behavior: "instant"
        });

    };


    /* =================================================
       EXIT MOCK TEST
       ================================================= */

    window.exitMockTest = function () {

        console.log(
            "FINAL FIX: EXIT MOCK TEST"
        );


        /* Stop timer */

        try {

            if (
                typeof mockTimerInterval !==
                "undefined" &&
                mockTimerInterval
            ) {

                clearInterval(
                    mockTimerInterval
                );

                mockTimerInterval =
                    null;

            }

        } catch (error) {

            console.log(error);

        }


        /* Hide mock page */

        hidePage(
            "mockTestPage"
        );


        /* Reset mock data */

        try {

            if (
                typeof mockQuestions !==
                "undefined"
            ) {

                mockQuestions = [];

            }

            if (
                typeof currentMockIdx !==
                "undefined"
            ) {

                currentMockIdx = 0;

            }

            if (
                typeof mockAnswerState !==
                "undefined"
            ) {

                mockAnswerState = {};

            }

            if (
                typeof currentMockSheet !==
                "undefined"
            ) {

                currentMockSheet = "";

            }

        } catch (error) {

            console.log(error);

        }


        /* Back to login */

        showPage(
            "loginPage",
            "flex"
        );


        window.scrollTo({
            top: 0,
            behavior: "instant"
        });

    };

    // Keep the announcement page synchronized with Google Sheets.
    // If B21 is changed to NO while students are on the topper page,
    // the old verification page is restored automatically (within 10 seconds).
    function isAnnouncementPageActive(){
        return ["resultComingSoonPage", "resultLiveRevealPage", "topperAnnouncementPage", "studentResultPage", "marksheetPage", "resultVerifyPage"].some(function(id){
            const page = document.getElementById(id);
            return !!page && !page.classList.contains("hidden") &&
                page.style.display !== "none";
        });
    }

    function configureResultLiveActions(data){
        // The public result table is now the default B19=YES destination.
        // B20=YES switches to the Topper page; no student verification page is used here.
        const topperButton = document.getElementById("openTopperListFromLive");
        const studentButton = document.getElementById("openStudentResultFromLive");
        if(topperButton) topperButton.style.display = "none";
        if(studentButton) studentButton.style.display = "none";
    }
    window.configureResultLiveActions = configureResultLiveActions;

    window.openPublishedTopperList = function(){
        fetch(SCRIPT_URL + "?action=resultPublication&_=" + Date.now(), {cache:"no-store"})
        .then(function(r){ return r.json(); })
        .then(function(data){
            if(!data || data.status !== "SUCCESS" || !data.resultLive || !data.topperMode || data.verificationOnly){
                alert("Topper list is not available right now.");
                return;
            }
            window.resetTopperRevealSequence();
            if(typeof window.renderTopperAnnouncement === "function") window.renderTopperAnnouncement(data);
            window.showResultControlPage("topperAnnouncementPage");
        })
        .catch(function(){ alert("Unable to load topper list. Please try again."); });
    };

    window.openPublicStudentResult = function(){
        openPublicResultTable();
    };

    window.openOriginalStudentResult = function(){
        if(typeof window.showResultControlPage === "function"){
            window.showResultControlPage("resultVerifyPage");
        }else{
            const page = document.getElementById("resultVerifyPage");
            if(page){
                page.classList.remove("hidden");
                page.style.setProperty("display","block","important");
                page.style.setProperty("visibility","visible","important");
                page.style.setProperty("opacity","1","important");
                page.style.setProperty("pointer-events","auto","important");
            }
        }
    };

    let ikonResultCurtainInProgress = false;
    let ikonResultCurtainCompleted = false;
    let ikonResultCurtainRunId = 0;
    let ikonResultCurtainTimerIds = [];

    function clearResultCurtainTimers(){
        ikonResultCurtainTimerIds.forEach(function(id){ window.clearTimeout(id); });
        ikonResultCurtainTimerIds = [];
    }

    function scheduleResultCurtain(fn, delay, runId){
        const id = window.setTimeout(function(){
            if(runId !== ikonResultCurtainRunId) return;
            fn();
        }, delay);
        ikonResultCurtainTimerIds.push(id);
        return id;
    }


    function runIkonPartyPopper(durationMs){
        const duration = durationMs || 10000;
        const old = document.getElementById("ikonPartyPopperCanvas");
        if(old) old.remove();

        const canvas = document.createElement("canvas");
        canvas.id = "ikonPartyPopperCanvas";
        canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:1000000";
        document.body.appendChild(canvas);
        const ctx = canvas.getContext("2d");
        let w=0,h=0,raf=0;
        const particles=[];
        const colors=["#f5c451","#e63946","#2563eb","#16a34a","#a855f7","#fb923c","#ffffff"];
        function resize(){
            const dpr=Math.min(window.devicePixelRatio||1,2);
            w=window.innerWidth; h=window.innerHeight;
            canvas.width=Math.floor(w*dpr); canvas.height=Math.floor(h*dpr);
            ctx.setTransform(dpr,0,0,dpr,0,0);
        }
        resize();
        const resizeHandler=()=>resize();
        window.addEventListener("resize",resizeHandler);
        const started=performance.now();
        let lastBurst=0;
        function burst(){
            const originX=Math.random()<.5?w*.08:w*.92;
            const originY=h*.72;
            for(let i=0;i<75;i++){
                const angle=(-Math.PI/2)+(Math.random()-.5)*1.65;
                const speed=3+Math.random()*7;
                particles.push({
                    x:originX,y:originY,
                    vx:Math.cos(angle)*speed*(originX<w/2?1:-1),
                    vy:Math.sin(angle)*speed,
                    g:.12+Math.random()*.09,
                    size:3+Math.random()*5,
                    rot:Math.random()*6.28,
                    vr:(Math.random()-.5)*.25,
                    color:colors[Math.floor(Math.random()*colors.length)],
                    life:100+Math.random()*45
                });
            }
        }
        function frame(now){
            ctx.clearRect(0,0,w,h);
            if(now-started<duration && now-lastBurst>650){
                burst(); lastBurst=now;
            }
            for(let i=particles.length-1;i>=0;i--){
                const p=particles[i];
                p.x+=p.vx; p.y+=p.vy; p.vy+=p.g; p.rot+=p.vr; p.life--;
                ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.rot);
                ctx.fillStyle=p.color; ctx.globalAlpha=Math.min(1,p.life/25);
                ctx.fillRect(-p.size/2,-p.size/2,p.size,p.size*1.6);
                ctx.restore();
                if(p.life<=0 || p.y>h+30) particles.splice(i,1);
            }
            if(now-started<duration || particles.length){
                raf=requestAnimationFrame(frame);
            }else{
                cancelAnimationFrame(raf);
                window.removeEventListener("resize",resizeHandler);
                canvas.remove();
            }
        }
        burst();
        raf=requestAnimationFrame(frame);
    }

    // Result-reveal audio: warm cinematic success fanfare with bright chimes.
    let ikonResultAudioContext = null;
    function prepareIkonResultAudio(){
        try{
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if(!AudioCtx) return;
            if(!ikonResultAudioContext) ikonResultAudioContext = new AudioCtx();
            if(ikonResultAudioContext.state === "suspended") ikonResultAudioContext.resume().catch(function(){});
        }catch(error){ console.warn("Result audio initialization unavailable:", error); }
    }
    // Public bridge for the final navigation controller.
    window.prepareIkonResultAudio = prepareIkonResultAudio;

    function playIkonResultFanfare(durationMs){
        const duration = Math.max(2500, durationMs || 10000);
        try{
            prepareIkonResultAudio();
            const ctx = ikonResultAudioContext;
            if(!ctx) return;
            if(ctx.state === "suspended") ctx.resume().catch(function(){});
            const start = ctx.currentTime + 0.08;
            const end = start + duration / 1000;
            const chords = [
                [523.25,659.25,783.99],
                [587.33,739.99,880.00],
                [659.25,783.99,987.77]
            ];
            function tone(freq, at, length, volume, type){
                const osc=ctx.createOscillator(), gain=ctx.createGain(), filter=ctx.createBiquadFilter();
                osc.type=type||"sine";
                osc.frequency.setValueAtTime(freq,at);
                filter.type="lowpass"; filter.frequency.setValueAtTime(2800,at);
                gain.gain.setValueAtTime(0.0001,at);
                gain.gain.exponentialRampToValueAtTime(volume,at+0.035);
                gain.gain.exponentialRampToValueAtTime(0.0001,at+length);
                osc.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
                osc.start(at); osc.stop(at+length+0.02);
            }
            // Opening triumphant chord.
            [261.63,329.63,392.00,523.25,659.25].forEach(function(f,i){
                tone(f,start+i*0.018,1.65,i<3?0.22:0.17,"triangle");
            });
            // Repeating bright success chimes, synchronized with the result celebration.
            let beat=0;
            for(let at=start+0.75;at<end;at+=1.05){
                const chord=chords[beat%chords.length];
                chord.forEach(function(f,i){ tone(f,at+i*0.055,0.72,0.16,"sine"); });
                tone(chord[2]*2,at+0.10,0.48,0.09,"sine");
                beat++;
            }
        }catch(error){ console.warn("Result fanfare playback failed:",error); }
    }

    function openPublicResultTable(){
        // Remove the countdown/curtain screen completely before showing results.
        const revealPage = document.getElementById("resultLiveRevealPage");
        if(revealPage){
            revealPage.classList.remove("is-curtain-opening");
            revealPage.classList.add("hidden");
            revealPage.style.setProperty("display","none","important");
            revealPage.style.setProperty("visibility","hidden","important");
            revealPage.style.setProperty("opacity","0","important");
            revealPage.style.setProperty("pointer-events","none","important");
        }
        window.showResultControlPage("studentResultPage");

        // Hide the examination-date selector: public announcement always shows
        // every published record for 16 October 2026.
        const dateBox = document.getElementById("studentExamDateBox");
        if(dateBox) dateBox.style.setProperty("display","none","important");

        if(typeof window.verifyResultStudent === "function"){
            window.verifyResultStudent(true);

            // The API expects ISO date format (yyyy-MM-dd).
            // This loads all published records for 16-10-2026 automatically.
            window.setTimeout(function(){
                if(typeof window.loadStudentResultsByDate === "function"){
                    window.loadStudentResultsByDate("2026-10-16");
                    window.setTimeout(function(){
                        if(typeof runIkonPartyPopper === "function"){
                            runIkonPartyPopper(10000);
                            playIkonResultFanfare(10000);
                        }
                    }, 900);
                }else{
                    console.error("Student result date loader is unavailable.");
                }
            }, 150);
        }else{
            console.error("Public result loader is not available.");
            alert("Result list loader could not be found. Please refresh and try again.");
        }
    }

    function showResultLiveAnnouncement(runId){
        if(runId !== ikonResultCurtainRunId) return;
        const page = document.getElementById("resultLiveRevealPage");
        if(!page){
            ikonResultCurtainInProgress = false;
            ikonResultCurtainCompleted = true;
            openPublicResultTable();
            return;
        }

        // The curtain is already fully open. Reveal the announcement as a separate,
        // full-screen moment before the public result table is loaded.
        page.classList.remove("is-curtain-opening");
        page.classList.remove("is-result-live-announcing");
        void page.offsetWidth;
        page.classList.add("is-result-live-announcing");
        const frame = page.querySelector(".ikon-curtain-frame");
        if(frame) frame.style.setProperty("visibility","hidden","important");

        const content = page.querySelector(".ikon-live-content");
        if(content){
            content.style.removeProperty("display");
            content.style.setProperty("visibility","visible","important");
            content.style.setProperty("opacity","1","important");
        }
        const countdown = page.querySelector(".ikon-live-countdown");
        if(countdown) countdown.style.setProperty("display","none","important");
        const subline = page.querySelector(".ikon-live-subline");
        if(subline) subline.style.setProperty("display","none","important");
        const stage = page.querySelector(".ikon-live-stage");
        if(stage){
            stage.style.removeProperty("background");
            stage.style.removeProperty("border-color");
            stage.style.removeProperty("box-shadow");
        }
        // Restart the entrance animation reliably on every result announcement.
        const reveal = page.querySelector(".ikon-live-reveal");
        if(reveal){
            reveal.style.animation = "none";
            void reveal.offsetWidth;
            reveal.style.removeProperty("animation");
        }
        const trophy = page.querySelector(".ikon-live-trophy");
        if(trophy){
            trophy.style.animation = "none";
            void trophy.offsetWidth;
            trophy.style.removeProperty("animation");
        }

        // Give the large announcement enough time to be seen before showing results.
        scheduleResultCurtain(function(){
            if(runId !== ikonResultCurtainRunId) return;
            ikonResultCurtainInProgress = false;
            ikonResultCurtainCompleted = true;
            openPublicResultTable();
        }, 2000, runId);
    }

    function finishResultCurtain(runId){
        if(runId !== ikonResultCurtainRunId || ikonResultCurtainCompleted) return;
        clearResultCurtainTimers();

        // The curtain is already fully open here. Do NOT fetch publication settings again:
        // that network round-trip was adding several seconds before RESULT IS LIVE.
        // Show RESULT IS LIVE exactly 1 second after the curtain-open animation completes.
        scheduleResultCurtain(function(){
            if(runId !== ikonResultCurtainRunId) return;
            showResultLiveAnnouncement(runId);
        }, 1000, runId);
    }

    // Spoken countdown (uses the browser's built-in speech engine; no external audio files).
    function speakIkonCountdown(value){
        try{
            if(!window.speechSynthesis || typeof SpeechSynthesisUtterance === "undefined") return;
            window.speechSynthesis.cancel();
            const words = {5:"Five",4:"Four",3:"Three",2:"Two",1:"One"};
            const utterance = new SpeechSynthesisUtterance(words[value] || String(value));
            utterance.lang = "en-IN";
            utterance.rate = 0.88;
            utterance.pitch = 1.08;
            utterance.volume = 1;
            window.speechSynthesis.speak(utterance);
        }catch(error){ console.warn("Countdown voice unavailable:", error); }
    }

    function startResultCurtain(){
        if(ikonResultCurtainInProgress) return;
        if(ikonResultCurtainCompleted){
            openPublicResultTable();
            return;
        }

        ikonResultCurtainInProgress = true;
        const runId = ++ikonResultCurtainRunId;
        clearResultCurtainTimers();

        const page = document.getElementById("resultLiveRevealPage");
        if(!page){
            ikonResultCurtainInProgress = false;
            openPublicResultTable();
            return;
        }

        window.showResultControlPage("resultLiveRevealPage");

        const countdown = page.querySelector(".ikon-live-countdown");
        const numbers = countdown ? Array.from(countdown.querySelectorAll(".ikon-live-count")) : [];
        const left = page.querySelector(".ikon-curtain.left");
        const right = page.querySelector(".ikon-curtain.right");

        // Reset all visual elements to the closed-curtain / hidden-count state.
        const resetLiveContent = page.querySelector(".ikon-live-content");
        if(resetLiveContent){
            resetLiveContent.style.removeProperty("display");
            resetLiveContent.style.removeProperty("visibility");
            resetLiveContent.style.removeProperty("opacity");
        }
        const resetLiveStage = page.querySelector(".ikon-live-stage");
        if(resetLiveStage){
            resetLiveStage.style.removeProperty("background");
            resetLiveStage.style.removeProperty("border-color");
            resetLiveStage.style.removeProperty("box-shadow");
        }
        page.style.removeProperty("padding");
        page.style.removeProperty("background");
        page.classList.remove("is-curtain-opening");
        const initialCurtainFrame = page.querySelector(".ikon-curtain-frame");
        if(initialCurtainFrame){
            initialCurtainFrame.style.setProperty("visibility","hidden","important");
        }
        [left, right].forEach(function(el){
            if(!el) return;
            el.style.animation = "none";
            el.style.transform = "translateX(0) rotateY(0)";
            el.style.opacity = "1";
        });
        numbers.forEach(function(el){
            el.classList.remove("is-current");
            el.style.animation = "none";
            el.style.opacity = "0";
            el.style.visibility = "hidden";
        });

        void page.offsetWidth;

        // PHASE 1: countdown first — 5, 4, 3, 2, 1, one at a time.
        let value = 5;
        function showNextNumber(){
            if(runId !== ikonResultCurtainRunId) return;

            // Countdown is a direct, visible DOM state; it does not depend on CSS animation.
            numbers.forEach(function(el){
                el.classList.remove("is-current");
                el.style.setProperty("display","none","important");
                el.style.setProperty("opacity","0","important");
                el.style.setProperty("visibility","hidden","important");
                el.style.animation = "none";
            });

            const current = numbers.find(function(el){
                return el.textContent.trim() === String(value);
            });
            if(current){
                speakIkonCountdown(value);
                current.style.setProperty("display","flex","important");
                current.style.setProperty("opacity","1","important");
                current.style.setProperty("visibility","visible","important");
                current.style.setProperty("z-index","12","important");
                current.style.animation = "none";
                current.classList.add("is-current");
            }

            if(value === 1){
                scheduleResultCurtain(function(){
                    // Countdown finished: remove the complete timer design immediately.
                    // The curtain frame remains and becomes the only visible layer.
                    const liveContent = page.querySelector(".ikon-live-content");
                    if(liveContent){
                        liveContent.style.setProperty("display","none","important");
                        liveContent.style.setProperty("visibility","hidden","important");
                        liveContent.style.setProperty("opacity","0","important");
                    }
                    const liveStage = page.querySelector(".ikon-live-stage");
                    if(liveStage){
                        liveStage.style.setProperty("background","transparent","important");
                        liveStage.style.setProperty("border-color","transparent","important");
                        liveStage.style.setProperty("box-shadow","none","important");
                    }
                    numbers.forEach(function(el){
                        el.classList.remove("is-current");
                        el.style.setProperty("display","none","important");
                        el.style.setProperty("visibility","hidden","important");
                        el.style.setProperty("opacity","0","important");
                    });
                    // Show curtains only after the 5-second countdown.
                    page.classList.add("is-curtain-opening");
                    const curtainFrame = page.querySelector(".ikon-curtain-frame");
                    if(curtainFrame){
                        curtainFrame.style.setProperty("visibility","visible","important");
                        curtainFrame.style.setProperty("z-index","20","important");
                    }

                    // Animate with Web Animations API so reduced-motion CSS or
                    // competing stylesheet rules cannot cancel the 10-second opening.
                    const animations = [];
                    if(left && typeof left.animate === "function"){
                        animations.push(left.animate(
                            [
                                { transform:"perspective(900px) translateX(0) rotateY(0deg)", opacity:1 },
                                { transform:"perspective(900px) translateX(-105%) rotateY(-78deg)", opacity:0.12 }
                            ],
                            { duration:4000, easing:"cubic-bezier(.22,.61,.36,1)", fill:"forwards" }
                        ));
                    }
                    if(right && typeof right.animate === "function"){
                        animations.push(right.animate(
                            [
                                { transform:"perspective(900px) translateX(0) rotateY(0deg)", opacity:1 },
                                { transform:"perspective(900px) translateX(105%) rotateY(78deg)", opacity:0.12 }
                            ],
                            { duration:4000, easing:"cubic-bezier(.22,.61,.36,1)", fill:"forwards" }
                        ));
                    }

                    // Always finish and remove the announcement overlay after 10 seconds.
                    scheduleResultCurtain(function(){
                        animations.forEach(function(animation){
                            try{ animation.cancel(); }catch(e){}
                        });
                        if(curtainFrame){
                            curtainFrame.style.setProperty("visibility","hidden","important");
                        }
                        page.classList.remove("is-curtain-opening");
                        finishResultCurtain(runId);
                    }, 4000, runId);
                }, 1000, runId);
            }else{
                value -= 1;
                scheduleResultCurtain(showNextNumber, 1000, runId);
            }
        }
        showNextNumber();
    }

    window.startResultCurtainFlow = startResultCurtain;

    function refreshAnnouncementState(){
        if(!isAnnouncementPageActive()) return;

        const revealOverlay = document.getElementById("resultLiveRevealPage");
        if(ikonResultCurtainInProgress && revealOverlay &&
           !revealOverlay.classList.contains("hidden")) return;

        fetch(SCRIPT_URL + "?action=resultPublication&_=" + Date.now(), {cache:"no-store"})
        .then(function(response){
            if(!response.ok) throw new Error("Server Error: " + response.status);
            return response.json();
        })
        .then(function(data){
            if(!data || data.status !== "SUCCESS") return;

            if(!data.resultLive){
                ikonResultCurtainRunId++;
                clearResultCurtainTimers();
                ikonResultCurtainInProgress = false;
                ikonResultCurtainCompleted = false;
                const revealPage = document.getElementById("resultLiveRevealPage");
                if(revealPage) revealPage.classList.remove("is-curtain-opening");
                window.showResultControlPage("resultComingSoonPage");
                return;
            }

            // B21=YES: keep the legacy verification page as the entry point,
            // but never pull a student back after the result list/marksheet is open.
            if(data.verificationOnly){
                const resultPage = document.getElementById("studentResultPage");
                const marksheetPage = document.getElementById("marksheetPage");
                const resultPageIsVisible = !!resultPage &&
                    !resultPage.classList.contains("hidden") &&
                    resultPage.style.display !== "none";
                const marksheetPageIsVisible = !!marksheetPage &&
                    !marksheetPage.classList.contains("hidden") &&
                    marksheetPage.style.display !== "none";

                if(resultPageIsVisible || marksheetPageIsVisible) return;

                ikonResultCurtainRunId++;
                clearResultCurtainTimers();
                ikonResultCurtainInProgress = false;
                ikonResultCurtainCompleted = false;
                const revealPage = document.getElementById("resultLiveRevealPage");
                if(revealPage){
                    revealPage.classList.remove("is-curtain-opening","is-result-live-announcing");
                }
                window.showResultControlPage("resultVerifyPage");
                return;
            }

            // If the result list is already visible, B20=YES changes it to the topper page.
            const resultPage = document.getElementById("studentResultPage");
            const resultPageIsVisible = resultPage &&
                !resultPage.classList.contains("hidden") &&
                resultPage.style.display !== "none";

            const topperPage = document.getElementById("topperAnnouncementPage");
            const topperPageIsVisible = topperPage &&
                !topperPage.classList.contains("hidden") &&
                topperPage.style.display !== "none";

            if(ikonResultCurtainInProgress) return;

            if(ikonResultCurtainCompleted){
                if(data.topperMode){
                    if(typeof window.renderTopperAnnouncement === "function") window.renderTopperAnnouncement(data);
                    window.showResultControlPage("topperAnnouncementPage");
                    if(typeof window.updateTopperAdminControls === "function") window.updateTopperAdminControls(data);
                }else if(topperPageIsVisible || !resultPageIsVisible){
                    openPublicResultTable();
                }
                return;
            }

            // B19 has just switched ON: play the curtain first, then route by B20.
            startResultCurtain();
        })
        .catch(function(error){
            console.warn("Announcement auto-refresh:", error);
        });
    }

    // View Result now enters the publication flow first instead of opening
    // the legacy verification form directly.
    window.openResultVerifyPage = function(event){
        if(event){
            event.preventDefault();
            event.stopPropagation();
        }

        fetch(SCRIPT_URL + "?action=resultPublication&_=" + Date.now(), {cache:"no-store"})
        .then(function(response){
            if(!response.ok) throw new Error("Server Error: " + response.status);
            return response.json();
        })
        .then(function(data){
            if(!data || data.status !== "SUCCESS"){
                throw new Error("Unable to read result publication settings.");
            }

            ikonResultCurtainInProgress = false;
            ikonResultCurtainCompleted = false;

            if(!data.resultLive){
                window.showResultControlPage("resultComingSoonPage");
                return;
            }

            // B21=YES: show the legacy verification page directly.
            // Student enters 16112001 there, then continues to result list/marksheet.
            if(data.verificationOnly){
                window.showResultControlPage("resultVerifyPage");
                return;
            }

            // B21=NO: retain the existing countdown + curtain + RESULT IS LIVE flow.
            startResultCurtain();
        })
        .catch(function(error){
            console.error("Result publication entry error:", error);
            // Fail safely to the original verification route if publication
            // settings cannot be reached; do not silently expose unpublished data.
            if(typeof window.openLegacyResultVerifyPage === "function"){
                window.openLegacyResultVerifyPage(event);
            }
        });
    };

    window.setInterval(refreshAnnouncementState, 10000);

})();
/* =========================================================
   FINAL NAVIGATION CONTROLLER
   VIEW RESULT / MOCK TEST / LOGIN
   ========================================================= */

/* =========================================================
   HIDE PAGE
   ========================================================= */

function ikonHidePage(id) {

    const el = document.getElementById(id);

    if (!el) return;

    el.classList.add("hidden");

    el.style.setProperty(
        "display",
        "none",
        "important"
    );

    el.style.setProperty(
        "visibility",
        "hidden",
        "important"
    );

    el.style.setProperty(
        "opacity",
        "0",
        "important"
    );

    el.style.setProperty(
        "pointer-events",
        "none",
        "important"
    );
}


/* =========================================================
   SHOW PAGE
   ========================================================= */

function ikonShowPage(id, displayType) {

    const el = document.getElementById(id);

    if (!el) return null;

    el.classList.remove("hidden");

    el.style.setProperty(
        "display",
        displayType || "block",
        "important"
    );

    el.style.setProperty(
        "visibility",
        "visible",
        "important"
    );

    el.style.setProperty(
        "opacity",
        "1",
        "important"
    );

    el.style.setProperty(
        "pointer-events",
        "auto",
        "important"
    );

    return el;
}


/* =========================================================
   HIDE ALL PAGES
   ========================================================= */

function ikonHideAllPages() {

    const pages = [

        "loginPage",

        "examFormPage",

        "resultVerifyPage",
        "studentResultPage",
        "marksheetPage",

        "mockTestModal",
        "mockTestPage",

        "examTypePage",
        "theoryPaperPage",
        "practicalPaperPage",
        "practicalPage",

        "verificationPage",
        "practicalVerificationPage",

        "instructionPage",
        "waitingPage",
        "testPage",
        "successPage",

        "hallTicketVerifyPage",
        "hallTicketPage",

        "leaderboardPage",

        "adminVerifyPage",
        "adminDevicePage"

    ];

    pages.forEach(function(id) {

        ikonHidePage(id);

    });

}


/* =========================================================
   VIEW RESULT
   ========================================================= */

window.openResultVerifyPage = function(event) {

    if (event) {

        event.preventDefault();
        event.stopPropagation();

    }

    console.log(
        "NAVIGATION: VIEW RESULT"
    );


    /* Hide all pages */

    ikonHideAllPages();


    /* Show Result Verification */

    const page =
        ikonShowPage(
            "resultVerifyPage",
            "block"
        );


    if (!page) {

        console.error(
            "ERROR: resultVerifyPage not found"
        );

        return;

    }


    /* Reset input */

    const input =
        document.getElementById(
            "resultStudentID"
        );

    if (input) {

        input.value = "";

    }


    /* Force result box visible */

    const box =
        page.querySelector(
            ".result-box"
        );

    if (box) {

        box.style.setProperty(
            "display",
            "block",
            "important"
        );

        box.style.setProperty(
            "visibility",
            "visible",
            "important"
        );

        box.style.setProperty(
            "opacity",
            "1",
            "important"
        );

        box.style.setProperty(
            "pointer-events",
            "auto",
            "important"
        );

    }


    window.scrollTo({
        top: 0,
        behavior: "instant"
    });

};


/* =========================================================
   MOCK TEST MODAL
   ========================================================= */

window.openMockTestModal = function(event) {

    if (event) {

        event.preventDefault();
        event.stopPropagation();

    }

    console.log(
        "NAVIGATION: MOCK TEST"
    );


    /* Hide all pages */

    ikonHideAllPages();


    /* Get modal */

    const modal =
        document.getElementById(
            "mockTestModal"
        );


    if (!modal) {

        console.error(
            "ERROR: mockTestModal not found"
        );

        return;

    }


    /* Show modal */

    modal.classList.remove(
        "hidden"
    );

    modal.style.setProperty(
        "display",
        "flex",
        "important"
    );

    modal.style.setProperty(
        "visibility",
        "visible",
        "important"
    );

    modal.style.setProperty(
        "opacity",
        "1",
        "important"
    );

    modal.style.setProperty(
        "pointer-events",
        "auto",
        "important"
    );

    modal.style.setProperty(
        "position",
        "fixed",
        "important"
    );

    modal.style.setProperty(
        "inset",
        "0",
        "important"
    );

    modal.style.setProperty(
        "z-index",
        "999999",
        "important"
    );


    window.scrollTo({
        top: 0,
        behavior: "instant"
    });

};


/* =========================================================
   LOGIN PAGE
   ========================================================= */

window.openLoginPage = function(event) {

    if (event) {

        event.preventDefault();
        event.stopPropagation();

    }

    console.log(
        "NAVIGATION: LOGIN"
    );

    ikonHideAllPages();

    const login =
        ikonShowPage(
            "loginPage",
            "block"
        );

    if (!login) {

        console.error(
            "ERROR: loginPage not found"
        );

        return;

    }

    window.scrollTo({
        top: 0,
        behavior: "instant"
    });

};


/* =========================================================
   FINAL CHECK
   ========================================================= */

console.log(
    "FINAL NAVIGATION CONTROLLER LOADED"
);
/* =====================================================
   FINAL BLANK PAGE FIX
   VIEW RESULT + MOCK TEST
   ===================================================== */

window.openResultVerifyPage = function (event) {

    if (event) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
    }

    const login = document.getElementById("loginPage");
    const result = document.getElementById("resultVerifyPage");
    const modal = document.getElementById("mockTestModal");
    const mockPage = document.getElementById("mockTestPage");

    /* Hide only these navigation pages */
    [
        login,
        modal,
        mockPage,
        document.getElementById("examFormPage"),
        document.getElementById("examTypePage"),
        document.getElementById("theoryPaperPage"),
        document.getElementById("practicalPaperPage"),
        document.getElementById("practicalPage"),
        document.getElementById("verificationPage"),
        document.getElementById("practicalVerificationPage"),
        document.getElementById("instructionPage"),
        document.getElementById("waitingPage"),
        document.getElementById("testPage"),
        document.getElementById("successPage"),
        document.getElementById("hallTicketVerifyPage"),
        document.getElementById("hallTicketPage"),
        document.getElementById("studentResultPage"),
        document.getElementById("marksheetPage")
    ].forEach(function (el) {

        if (!el) return;

        el.classList.add("hidden");

        el.style.setProperty(
            "display",
            "none",
            "important"
        );

        el.style.setProperty(
            "visibility",
            "hidden",
            "important"
        );

        el.style.setProperty(
            "opacity",
            "0",
            "important"
        );

        el.style.setProperty(
            "pointer-events",
            "none",
            "important"
        );
    });


    /* SHOW RESULT */
    if (!result) {
        console.error("resultVerifyPage not found");
        return;
    }

    result.classList.remove("hidden");

    result.style.setProperty(
        "display",
        "block",
        "important"
    );

    result.style.setProperty(
        "visibility",
        "visible",
        "important"
    );

    result.style.setProperty(
        "opacity",
        "1",
        "important"
    );

    result.style.setProperty(
        "pointer-events",
        "auto",
        "important"
    );

    result.style.setProperty(
        "position",
        "relative",
        "important"
    );

    result.style.setProperty(
        "z-index",
        "999999",
        "important"
    );


    /* SHOW RESULT BOX */
    const box =
        result.querySelector(".result-box");

    if (box) {

        box.style.setProperty(
            "display",
            "block",
            "important"
        );

        box.style.setProperty(
            "visibility",
            "visible",
            "important"
        );

        box.style.setProperty(
            "opacity",
            "1",
            "important"
        );

        box.style.setProperty(
            "pointer-events",
            "auto",
            "important"
        );
    }


    window.scrollTo(0, 0);

    console.log(
        "FINAL RESULT PAGE VISIBLE"
    );
};



window.openMockTestModal = function (event) {

    if (event) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
    }

    const login = document.getElementById("loginPage");
    const modal = document.getElementById("mockTestModal");
    const mockPage = document.getElementById("mockTestPage");
    const result = document.getElementById("resultVerifyPage");

    /* Hide login/result/mock paper page */

    [
        login,
        result,
        mockPage,
        document.getElementById("examFormPage"),
        document.getElementById("examTypePage"),
        document.getElementById("theoryPaperPage"),
        document.getElementById("practicalPaperPage"),
        document.getElementById("practicalPage"),
        document.getElementById("verificationPage"),
        document.getElementById("practicalVerificationPage"),
        document.getElementById("instructionPage"),
        document.getElementById("waitingPage"),
        document.getElementById("testPage"),
        document.getElementById("successPage"),
        document.getElementById("hallTicketVerifyPage"),
        document.getElementById("hallTicketPage"),
        document.getElementById("studentResultPage"),
        document.getElementById("marksheetPage")
    ].forEach(function (el) {

        if (!el) return;

        el.classList.add("hidden");

        el.style.setProperty(
            "display",
            "none",
            "important"
        );

        el.style.setProperty(
            "visibility",
            "hidden",
            "important"
        );

        el.style.setProperty(
            "opacity",
            "0",
            "important"
        );

        el.style.setProperty(
            "pointer-events",
            "none",
            "important"
        );
    });


    /* SHOW MOCK MODAL */

    if (!modal) {
        console.error("mockTestModal not found");
        return;
    }

    modal.classList.remove("hidden");

    modal.style.setProperty(
        "display",
        "flex",
        "important"
    );

    modal.style.setProperty(
        "visibility",
        "visible",
        "important"
    );

    modal.style.setProperty(
        "opacity",
        "1",
        "important"
    );

    modal.style.setProperty(
        "pointer-events",
        "auto",
        "important"
    );

    modal.style.setProperty(
        "position",
        "fixed",
        "important"
    );

    modal.style.setProperty(
        "inset",
        "0",
        "important"
    );

    modal.style.setProperty(
        "z-index",
        "999999",
        "important"
    );

    window.scrollTo(0, 0);

    console.log(
        "FINAL MOCK MODAL VISIBLE"
    );
};
//==================================================
// EXAM FORM CLOSED MESSAGE
//==================================================

function showExamFormClosedMessage(){

    // Remove old message if already present
    const old =
        document.getElementById(
            "examFormClosedOverlay"
        );

    if(old){
        old.remove();
    }


    const overlay =
        document.createElement("div");

    overlay.id =
        "examFormClosedOverlay";


    overlay.innerHTML = `

        <div style="
            width: min(92%, 500px);
            background: #ffffff;
            border-radius: 18px;
            padding: 32px 28px;
            text-align: center;
            box-shadow: 0 20px 60px rgba(0,0,0,0.25);
            border: 1px solid #e5e7eb;
            animation: examFormPopupIn 0.25s ease;
        ">

            <div style="
                width: 64px;
                height: 64px;
                margin: 0 auto 18px;
                border-radius: 50%;
                background: #fff1f2;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 30px;
            ">
                🔒
            </div>


            <h2 style="
                margin: 0 0 10px;
                font-size: 24px;
                color: #111827;
            ">
                Examination Form Closed
            </h2>


            <p style="
                margin: 0 auto 8px;
                color: #374151;
                font-size: 16px;
                line-height: 1.6;
            ">
                The last date for submission of the
                examination form has expired.
            </p>


            <p style="
                margin: 0 auto 24px;
                color: #6b7280;
                font-size: 14px;
                line-height: 1.5;
            ">
                Form submission is currently closed.
                Please contact the institute office
                for further assistance.
            </p>


            <button
                type="button"
                onclick="closeExamFormClosedMessage()"
                style="
                    border: none;
                    padding: 11px 28px;
                    border-radius: 10px;
                    background: #111827;
                    color: #ffffff;
                    font-size: 15px;
                    font-weight: 600;
                    cursor: pointer;
                "
            >
                OK
            </button>

        </div>
    `;


    overlay.style.cssText = `
        position: fixed;
        inset: 0;
        z-index: 999999;
        background: rgba(15,23,42,0.65);
        backdrop-filter: blur(5px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
    `;


    document.body.appendChild(overlay);
}


//==================================================
// CLOSE EXAM FORM CLOSED MESSAGE
//==================================================

function closeExamFormClosedMessage(){

    const overlay =
        document.getElementById(
            "examFormClosedOverlay"
        );

    if(overlay){

        overlay.remove();

    }

}


//==================================================
// EXAM FORM STATUS ERROR
//==================================================

function showExamFormStatusError(){

    const old =
        document.getElementById(
            "examFormStatusError"
        );

    if(old){
        old.remove();
    }


    const overlay =
        document.createElement("div");

    overlay.id =
        "examFormStatusError";


    overlay.innerHTML = `

        <div style="
            width: min(92%, 480px);
            background: #ffffff;
            border-radius: 18px;
            padding: 30px 25px;
            text-align: center;
            box-shadow: 0 20px 60px rgba(0,0,0,0.25);
        ">

            <div style="
                font-size: 42px;
                margin-bottom: 12px;
            ">
                ⚠️
            </div>


            <h2 style="
                margin: 0 0 10px;
                color: #111827;
            ">
                Unable to Check Form Status
            </h2>


            <p style="
                margin: 0 0 22px;
                color: #6b7280;
                line-height: 1.6;
            ">
                Please check your internet connection
                and try again.
            </p>


            <button
                type="button"
                onclick="this.closest('#examFormStatusError').remove()"
                style="
                    border: none;
                    padding: 11px 28px;
                    border-radius: 10px;
                    background: #111827;
                    color: white;
                    font-weight: 600;
                    cursor: pointer;
                "
            >
                OK
            </button>

        </div>
    `;


    overlay.style.cssText = `
        position: fixed;
        inset: 0;
        z-index: 999999;
        background: rgba(15,23,42,0.65);
        backdrop-filter: blur(5px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
    `;


    document.body.appendChild(overlay);

}
//====================================================
// FINAL MARKSHEET VISIBILITY FIX
//====================================================

(function(){

    const oldFillMarksheet =
        window.fillMarksheet;

    if(
        typeof oldFillMarksheet !==
        "function"
    ){

        console.error(
            "fillMarksheet function not found."
        );

        return;
    }


    window.fillMarksheet =
        function(data){

            // Original function run karo
            oldFillMarksheet(data);


            //========================================
            // FORCE MARKSHEET PAGE VISIBLE
            //========================================

            const page =
                document.getElementById(
                    "marksheetPage"
                );

            if(!page){

                console.error(
                    "marksheetPage not found."
                );

                return;
            }


            page.classList.remove(
                "hidden"
            );


            page.style.setProperty(
                "display",
                "block",
                "important"
            );

            page.style.setProperty(
                "visibility",
                "visible",
                "important"
            );

            page.style.setProperty(
                "opacity",
                "1",
                "important"
            );

            page.style.setProperty(
                "pointer-events",
                "auto",
                "important"
            );

            page.style.setProperty(
                "position",
                "relative",
                "important"
            );

            page.style.setProperty(
                "z-index",
                "999999",
                "important"
            );


            //========================================
            // MARKSHEET CONTENT FORCE VISIBLE
            //========================================

            const marksheet =
                page.querySelector(
                    ".marksheet"
                );

            if(marksheet){

                marksheet.style.setProperty(
                    "display",
                    "block",
                    "important"
                );

                marksheet.style.setProperty(
                    "visibility",
                    "visible",
                    "important"
                );

                marksheet.style.setProperty(
                    "opacity",
                    "1",
                    "important"
                );

                marksheet.style.setProperty(
                    "pointer-events",
                    "auto",
                    "important"
                );

            }


            //========================================
            // HIDE OTHER PAGES
            //========================================

            [
                "loginPage",
                "resultVerifyPage",
                "studentResultPage",
                "examFormPage",
                "hallTicketVerifyPage",
                "hallTicketPage",
                "mockTestModal",
                "mockTestPage"
            ].forEach(function(id){

                const el =
                    document.getElementById(id);

                if(!el) return;

                el.classList.add(
                    "hidden"
                );

                el.style.setProperty(
                    "display",
                    "none",
                    "important"
                );

                el.style.setProperty(
                    "visibility",
                    "hidden",
                    "important"
                );

                el.style.setProperty(
                    "pointer-events",
                    "none",
                    "important"
                );

            });


            //========================================
            // MARKSHEET AGAIN AFTER OTHER PAGES
            //========================================

            page.classList.remove(
                "hidden"
            );

            page.style.setProperty(
                "display",
                "block",
                "important"
            );

            page.style.setProperty(
                "visibility",
                "visible",
                "important"
            );

            page.style.setProperty(
                "opacity",
                "1",
                "important"
            );

            page.style.setProperty(
                "pointer-events",
                "auto",
                "important"
            );

            page.style.setProperty(
                "z-index",
                "999999",
                "important"
            );


            window.scrollTo({
                top: 0,
                behavior: "instant"
            });


            console.log(
                "FINAL MARKSHEET PAGE VISIBLE"
            );

        };

})();

//====================================================
// IKON BULK MARKSHEET PDF ZIP GENERATOR
// Uses existing marksheet HTML design
//====================================================

async function generateBulkMarksheetZIP(){

    // ADMIN SECURITY
    if(isAdminMode !== true || !adminToken){
        alert("Admin verification required.");
        return;
    }

    // SELECTED DATE
    const dateInput = document.getElementById(
        "dateWiseResultPDFInput"
    );

    const selectedDate = dateInput
        ? dateInput.value
        : "";

    // SELECTED PAPER
    const paperInput = document.getElementById(
        "dateWiseResultPaperInput"
    );

    const selectedPaper = paperInput
        ? paperInput.value.trim()
        : "";

    if(!selectedDate){
        alert("Please select an examination date.");
        return;
    }

    if(!selectedPaper){
        alert("Please select a paper.");
        return;
    }

    // REQUIRED LIBRARIES
    if(
        typeof JSZip === "undefined" ||
        !window.jspdf ||
        typeof html2canvas === "undefined"
    ){
        alert("PDF or ZIP library is not loaded.");
        return;
    }

    const button = document.getElementById(
        "bulkMarksheetZIPBtn"
    );

    const originalButtonText = button
        ? button.innerHTML
        : "";

    if(button){
        button.disabled = true;
        button.innerHTML = "⏳ Loading student records...";
    }

    try{

        //============================================
        // FETCH BULK MARKSHEET DATA
        //============================================

        const url =
            SCRIPT_URL +
            "?action=bulkMarksheets" +
            "&adminToken=" +
            encodeURIComponent(adminToken) +
            "&examDate=" +
            encodeURIComponent(selectedDate) +
            "&paper=" +
            encodeURIComponent(selectedPaper) +
            "&_=" +
            Date.now();

        const response = await fetch(url);

        if(!response.ok){
            throw new Error("Server error: " + response.status);
        }

        const data = await response.json();

        if(data.status === "UNAUTHORIZED"){
            isAdminMode = false;
            adminToken = "";
            throw new Error("Admin session expired. Please verify again.");
        }

        if(data.status !== "SUCCESS"){
            throw new Error(
                data.message || "Unable to load marksheets."
            );
        }

        const students = Array.isArray(data.results)
            ? data.results
            : [];

        if(students.length === 0){
            alert("No marksheets found for selected date and paper.");
            return;
        }

        //============================================
        // CHECK EXISTING MARKSHEET DESIGN
        //============================================

        const originalPage = document.getElementById(
            "marksheetPage"
        );

        if(!originalPage){
            throw new Error("Existing marksheet design not found.");
        }

        const { jsPDF } = window.jspdf;

        const zip = new JSZip();

        const folder = zip.folder("IKON_Bulk_Marksheets");

        let completed = 0;
        let failed = [];

        //============================================
        // HELPER: WAIT FOR IMAGES
        //============================================

        function waitForImage(img){

            return new Promise(function(resolve){

                if(!img || img.complete){
                    resolve();
                    return;
                }

                img.onload = resolve;
                img.onerror = resolve;

            });

        }

        //============================================
        // HELPER: POPULATE MARKSHEET
        //============================================

        function setMarksheetValue(root, id, value){

            const element = root.querySelector("#" + id);

            if(element){
                element.textContent =
                    value === null || value === undefined
                    ? ""
                    : String(value);
            }

        }

        //============================================
        // GENERATE EACH STUDENT PDF
        //============================================

        for(let i = 0; i < students.length; i++){

            const student = students[i];

            try{

                if(button){
                    button.innerHTML =
                        "⏳ Creating PDF " +
                        (i + 1) +
                        " / " +
                        students.length;
                }

                // CLONE COMPLETE EXISTING MARKSHEET PAGE
                const clonePage = originalPage.cloneNode(true);

                clonePage.classList.remove("hidden");

                clonePage.style.setProperty(
                    "display",
                    "block",
                    "important"
                );

                clonePage.style.position = "relative";

                clonePage.style.visibility = "visible";

                // HIDE ACTION BUTTONS
                const actionArea = clonePage.querySelector(
                    ".mkPage"
                );

                if(actionArea){
                    actionArea.style.display = "none";
                }

                const marksheet = clonePage.querySelector(
                    ".marksheet"
                );

                if(!marksheet){
                    throw new Error("Marksheet template missing.");
                }

                // OFFSCREEN RENDERING
                const wrapper = document.createElement("div");

                wrapper.style.position = "fixed";
                wrapper.style.left = "-12000px";
                wrapper.style.top = "0";
                wrapper.style.background = "#ffffff";
                wrapper.style.width = "max-content";
                wrapper.style.zIndex = "-1";

                wrapper.appendChild(clonePage);

                document.body.appendChild(wrapper);

                //====================================
                // STUDENT DETAILS
                //====================================

                const fields = {

                    mkMarksheetNo: student.marksheetNo,
                    mkRegNo: student.regNo,
                    mkStudentName: student.studentName,
                    mkCourse: student.course,
                    mkPaperName: student.paperName,

                    mkResultDate: student.resultDate,
                    mkIssueDate: student.issueDate,
                    mkExamDate: student.examDate,
                    mkExamCode: student.examCode,

                    mkTheory: student.theory,
                    mkPractical: student.practical,
                    mkViva: student.viva,
                    mkNotes: student.notes,
                    mkBehaviour: student.behaviour,
                    mkProject: student.project,

                    mkTotal: student.totalMarks,
                    mkPercentage: student.percentage,
                    mkGrade: student.grade,
                    mkResult: student.result

                };

                Object.keys(fields).forEach(function(id){

                    setMarksheetValue(
                        marksheet,
                        id,
                        fields[id]
                    );

                });
applyMarksheetResultStyle(
    marksheet,
    student.grade,
    student.result
);
                //====================================
                // STUDENT PHOTO
                //====================================

                const photo = marksheet.querySelector(
                    "#mkStudentPhoto"
                );

                if(photo){

                    photo.onerror = function(){

                        this.onerror = null;
                        this.src = "no-photo.jpeg";

                    };

                    photo.src =
                        String(student.regNo || "").trim() +
                        ".jpeg";

                }

                //====================================
                // QR CODE
                //====================================

                const qrImage = marksheet.querySelector(
                    "#mkQRCode"
                );

                if(qrImage && typeof QRCode !== "undefined"){

                    const qrHolder = document.createElement("div");

                    const verifyURL =
                        window.location.origin +
                        window.location.pathname +
                        "?verifyQR=" +
                        encodeURIComponent(student.regNo || "") +
                        "&paper=" +
                        encodeURIComponent(student.paperName || "");

                    new QRCode(qrHolder, {

                        text: verifyURL,
                        width: 150,
                        height: 150,
                        correctLevel: QRCode.CorrectLevel.H

                    });

                    const qrCanvas = qrHolder.querySelector("canvas");
                    const qrGeneratedImage = qrHolder.querySelector("img");

                    if(qrCanvas){

                        qrImage.src = qrCanvas.toDataURL("image/png");

                    }
                    else if(qrGeneratedImage){

                        qrImage.src = qrGeneratedImage.src;

                    }

                }

                //====================================
                // WAIT FOR IMAGES
                //====================================

                await Promise.all(

                    Array.from(
                        marksheet.querySelectorAll("img")
                    ).map(waitForImage)

                );

                // Give browser time to apply cloned styles
                await new Promise(function(resolve){
                    requestAnimationFrame(function(){
                        requestAnimationFrame(resolve);
                    });
                });

                //====================================
                // CONVERT MARKSHEET TO CANVAS
                //====================================

                const canvas = await html2canvas(marksheet, {

                    scale: 2,
                    useCORS: true,
                    allowTaint: true,
                    backgroundColor: "#ffffff",
                    scrollX: 0,
                    scrollY: 0,
                    imageTimeout: 15000,
                    logging: false

                });

                //====================================
                // CREATE INDIVIDUAL PDF
                //====================================

                const pdf = new jsPDF({

                    orientation: "portrait",
                    unit: "mm",
                    format: "a4",
                    compress: true

                });

                const pageWidth = 210;
                const pageHeight = 297;
                const margin = 8;

                const availableWidth =
                    pageWidth - (margin * 2);

                const availableHeight =
                    pageHeight - (margin * 2);

                let imageWidth = availableWidth;

                let imageHeight =
                    (canvas.height * imageWidth) / canvas.width;

                // FIT MARKSHEET ON ONE A4 PAGE
                if(imageHeight > availableHeight){

                    const ratio =
                        availableHeight / imageHeight;

                    imageWidth *= ratio;
                    imageHeight *= ratio;

                }

                const x =
                    (pageWidth - imageWidth) / 2;

                const y =
                    margin;

                const imageData = canvas.toDataURL(
                    "image/jpeg",
                    0.95
                );

                pdf.addImage(

                    imageData,
                    "JPEG",
                    x,
                    y,
                    imageWidth,
                    imageHeight,
                    "",
                    "FAST"

                );

                //====================================
                // FILE NAME
                //====================================

                const safeReg = String(
                    student.regNo || "Student"
                ).replace(/[\\/:*?"<>|]+/g, "_");

                const safeName = String(
                    student.studentName || "Student"
                ).replace(/[\\/:*?"<>|]+/g, "_");

                const fileName =
                    safeReg + "_" +
                    safeName + ".pdf";

                folder.file(
                    fileName,
                    pdf.output("blob")
                );

                completed++;

                // CLEAN UP
                wrapper.remove();

            }
            catch(studentError){

                console.error(
                    "Bulk marksheet error:",
                    student.regNo,
                    studentError
                );

                failed.push(
                    String(student.regNo || "Unknown") +
                    " - " +
                    String(student.studentName || "") +
                    " - " +
                    studentError.message
                );

                const oldWrapper = document.querySelector(
                    "body > div[style*='-12000px']"
                );

                if(oldWrapper){
                    oldWrapper.remove();
                }

            }

        }

        //============================================
        // NO SUCCESSFUL PDF
        //============================================

        if(completed === 0){
            throw new Error(
                "No PDF could be generated. Please check the browser console."
            );
        }

        //============================================
        // ADD ERROR REPORT IF REQUIRED
        //============================================

        if(failed.length > 0){

            folder.file(
                "Failed_Records.txt",
                failed.join("\n")
            );

        }

        //============================================
        // GENERATE ZIP
        //============================================

        if(button){
            button.innerHTML = "📦 Preparing ZIP...";
        }

        const zipBlob = await zip.generateAsync({

            type: "blob",
            compression: "DEFLATE",
            compressionOptions: {
                level: 5
            }

        });

        //============================================
        // DOWNLOAD ZIP
        //============================================

        const safePaper = selectedPaper.replace(
            /[\\/:*?"<>|]+/g,
            "_"
        );

        const zipFileName =
            "IKON_Marksheets_" +
            selectedDate +
            "_" +
            safePaper +
            ".zip";

        saveAs(zipBlob, zipFileName);

        alert(
            "Bulk Marksheet ZIP created successfully.\n\n" +
            "Total Records: " + students.length +
            "\nPDF Created: " + completed +
            "\nFailed: " + failed.length
        );

    }
    catch(error){

        console.error("Bulk ZIP Error:", error);

        alert(
            error.message ||
            "Unable to create Bulk Marksheet ZIP."
        );

    }
    finally{

        if(button){

            button.disabled = false;
            button.innerHTML = originalButtonText;

        }

    }

}

//====================================================
// MARKSHEET RESULT COLOR
// FAIL = RED
//====================================================

function applyMarksheetResultStyle(root, grade, result){

    if(!root) return;

    const gradeText = String(grade || "")
        .trim()
        .toUpperCase();

    const resultText = String(result || "")
        .trim()
        .toUpperCase();

    const isFail =
        gradeText === "F" ||
        gradeText.includes("FAIL") ||
        resultText === "FAIL" ||
        resultText.includes("FAIL");

    const gradeElement = root.querySelector("#mkGrade");
    const resultElement = root.querySelector("#mkResult");

    if(gradeElement){

        gradeElement.classList.toggle("mk-fail", isFail);

    }

    if(resultElement){

        resultElement.classList.toggle(
            "mk-fail",
            resultText.includes("FAIL")
        );

    }

}

//============================================================
// IKON RESULT ANNOUNCEMENT CONTROLLER
// Added after existing functions so original result / marksheet
// functions remain unchanged.
//============================================================
(function(){

    const originalOpenResultVerifyPage = window.openResultVerifyPage;
    // Expose the untouched legacy verification-page opener for the live-reveal CTA.
    window.openLegacyResultVerifyPage = originalOpenResultVerifyPage;

    const resultControlPages = [
        "loginPage", "examTypePage", "theoryPage", "practicalPage",
        "examFormPage", "mockTestModal", "mockTestPage",
        "hallTicketVerifyPage", "hallTicketPage", "studentResultPage",
        "marksheetPage", "leaderboardPage", "resultVerifyPage",
        "resultComingSoonPage", "resultLiveRevealPage", "topperAnnouncementPage"
    ];

    function hideResultControlPages(){
        resultControlPages.forEach(function(id){
            const el = document.getElementById(id);
            if(!el) return;
            el.classList.add("hidden");
            el.style.setProperty("display","none","important");
            el.style.setProperty("visibility","hidden","important");
            el.style.setProperty("opacity","0","important");
            el.style.setProperty("pointer-events","none","important");
        });
    }

    function showResultControlPage(id){
        const page = document.getElementById(id);
        if(!page){
            alert("Result announcement page not found: " + id);
            return;
        }

        // The status checker polls every 10 seconds. Do not reset an
        // announcement page that is already visible, or the browser jumps.
        const alreadyVisible =
            !page.classList.contains("hidden") &&
            page.style.display !== "none" &&
            page.style.visibility !== "hidden";

        if(alreadyVisible) return;

        hideResultControlPages();
        page.classList.remove("hidden");
        page.style.setProperty("display","block","important");
        page.style.setProperty("visibility","visible","important");
        page.style.setProperty("opacity","1","important");
        page.style.setProperty("pointer-events","auto","important");
        page.style.setProperty("position","relative","important");
        page.style.setProperty("z-index","99999","important");

        // Scroll only when switching to another result page, not on polling.
        window.scrollTo({top:0, behavior:"instant"});
    }

    // Share navigation helpers with the earlier announcement auto-refresh IIFE.
    window.hideResultControlPages = hideResultControlPages;
    window.showResultControlPage = showResultControlPage;

    function safePhotoUrl(value){
        const raw = String(value || "").trim();
        if(!raw) return "";
        try{
            const url = new URL(raw, window.location.href);
            if(url.protocol !== "https:" && url.protocol !== "http:") return "";
            return url.href;
        }catch(e){
            return "";
        }
    }

    function addTopperCard(container, topper, rank, medal){
        const rankNumber = String(rank || "").replace(/\D/g, "") || "3";
        const card = document.createElement("article");
        card.className = "ikon-winner-card rank-" + rankNumber;

        if(rankNumber === "1"){
            const crown = document.createElement("div");
            crown.className = "ikon-winner-crown";
            card.appendChild(crown);
        }

        const rankLabel = document.createElement("div");
        rankLabel.className = "ikon-winner-rank";
        rankLabel.textContent = medal + "  " + rank + " PLACE";
        card.appendChild(rankLabel);

        const photoWrap = document.createElement("div");
        photoWrap.className = "ikon-winner-photo-wrap";
        const registrationNo = String(topper.regNo || "").trim();
        const photoUrl = registrationNo
            ? safePhotoUrl(topper.photoUrl ||
                ("https://raw.githubusercontent.com/IKONWELFARESOCIETY/ikonquiz/main/" +
                encodeURIComponent(registrationNo) + ".jpeg"))
            : "";

        if(photoUrl){
            const image = document.createElement("img");
            image.className = "ikon-winner-photo";
            image.src = photoUrl;
            image.alt = topper.studentName || "Topper Photo";
            image.loading = "lazy";
            image.onerror = function(){
                this.onerror = null;
                this.style.display = "none";
                photoWrap.textContent = "👤";
                photoWrap.style.display = "grid";
                photoWrap.style.placeItems = "center";
                photoWrap.style.fontSize = "64px";
                photoWrap.style.color = "#91a0b6";
            };
            photoWrap.appendChild(image);
        }else{
            photoWrap.textContent = "👤";
            photoWrap.style.display = "grid";
            photoWrap.style.placeItems = "center";
            photoWrap.style.fontSize = "64px";
            photoWrap.style.color = "#91a0b6";
        }
        card.appendChild(photoWrap);

        const name = document.createElement("h2");
        name.className = "ikon-winner-name";
        name.textContent = topper.studentName || "Student Name";
        card.appendChild(name);

        const course = document.createElement("p");
        course.className = "ikon-winner-course";
        course.textContent = topper.course || "Course";
        card.appendChild(course);

        const reg = document.createElement("p");
        reg.className = "ikon-winner-reg";
        reg.textContent = "REGISTRATION NO. ";
        const regValue = document.createElement("strong");
        regValue.textContent = registrationNo || "—";
        reg.appendChild(regValue);
        card.appendChild(reg);

        const percentage = document.createElement("div");
        percentage.className = "ikon-winner-score ikon-score-counting";
        const scoreTarget = Number(topper.percentage || 0);
        percentage.textContent = "0%";
        percentage.setAttribute("aria-label", scoreTarget.toFixed(2) + " percent");
        card.appendChild(percentage);

        const foot = document.createElement("div");
        foot.className = "ikon-podium-foot";
        foot.textContent = rankNumber === "1" ? "CHAMPION" :
            (rankNumber === "2" ? "RUNNER-UP" : "SECOND RUNNER-UP");
        card.appendChild(foot);
        container.appendChild(card);

        // Count the percentage up as the winner card arrives.
        const scoreStart = performance.now();
        const scoreDuration = rankNumber === "1" ? 1900 : 1350;
        function animateScore(now){
            const progress = Math.min(1, (now - scoreStart) / scoreDuration);
            const eased = 1 - Math.pow(1 - progress, 3);
            const value = scoreTarget * eased;
            percentage.textContent = value.toFixed(2).replace(/\.00$/, "") + "%";
            if(progress < 1) requestAnimationFrame(animateScore);
            else percentage.textContent = scoreTarget.toFixed(2).replace(/\.00$/, "") + "%";
        }
        requestAnimationFrame(animateScore);

        if(rankNumber === "1"){
            // Short celebratory burst only for the champion reveal.
            const burst = document.createElement("div");
            burst.className = "ikon-champion-burst";
            burst.setAttribute("aria-hidden", "true");
            card.appendChild(burst);
            window.setTimeout(function(){ if(burst.parentNode) burst.remove(); }, 2400);
        }
    }

    function setTopperRevealButton(label, disabled){
        const button = document.getElementById("revealNextTopperBtn");
        if(!button) return;
        const labelNode = button.querySelector(".ikon-reveal-btn-label");
        if(labelNode) labelNode.textContent = label;
        else button.textContent = label;
        if(typeof disabled === "boolean") button.disabled = disabled;
    }

    function updateTopperRevealSteps(){
        const steps = document.querySelectorAll(".ikon-reveal-step");
        steps.forEach(function(step){
            const rank = step.getAttribute("data-reveal-step");
            const position = ikonTopperRevealQueue.findIndex(function(item){ return item.rank.startsWith(rank); });
            const current = ikonTopperRevealQueue[ikonTopperRevealIndex];
            step.classList.toggle("is-done", position >= 0 && position < ikonTopperRevealIndex);
            step.classList.toggle("is-current", !!current && current.rank.startsWith(rank));
        });
    }

    let ikonTopperRevealQueue = [];
    let ikonTopperRevealIndex = 0;

    window.resetTopperRevealSequence = function(){
        ikonTopperRevealQueue = [];
        ikonTopperRevealIndex = 0;
        const container = document.getElementById("topperCards");
        if(container) container.innerHTML = "";
        window.ikonTopperCardsSignature = "";
        const button = document.getElementById("revealNextTopperBtn");
        const hint = document.getElementById("topperRevealHint");
        if(button){
            button.disabled = false;
            button.style.display = "inline-flex";
            setTopperRevealButton("REVEAL 3RD PLACE", false);
        }
        if(hint) hint.textContent = "The winners will be revealed one by one.";
    };

    function renderTopperAnnouncement(data){
        window.ikonLatestTopperData = data;
        const container = document.getElementById("topperCards");
        const message = document.getElementById("topperAnnouncementMessage");
        if(!container || !message) return;

        const toppers = Array.isArray(data.toppers) ? data.toppers : [];
        const allStages = [
            {index:2, visible:!!data.publish3rd, rank:"3RD", medal:"🥉"},
            {index:1, visible:!!data.publish2nd, rank:"2ND", medal:"🥈"},
            {index:0, visible:!!data.publish1st, rank:"1ST", medal:"🥇"}
        ];
        const available = allStages.filter(function(stage){
            return stage.visible && !!toppers[stage.index];
        });

        // Keep the queue stable on 10-second background refresh.
        const oldRanks = ikonTopperRevealQueue.map(function(stage){ return stage.rank; }).join(",");
        const newRanks = available.map(function(stage){ return stage.rank; }).join(",");
        if(oldRanks !== newRanks){
            const alreadyRevealed = ikonTopperRevealQueue.slice(0, ikonTopperRevealIndex)
                .map(function(stage){ return stage.rank; });
            ikonTopperRevealQueue = available;
            ikonTopperRevealIndex = alreadyRevealed.filter(function(rank){
                return newRanks.split(",").indexOf(rank) !== -1;
            }).length;
        }else{
            ikonTopperRevealQueue = available;
        }

        // Keep existing DOM/images intact when the published data and reveal
        // state have not changed. This prevents photos blinking on each poll.
        const cardSignature = JSON.stringify({
            ranks: newRanks,
            revealIndex: ikonTopperRevealIndex,
            visible: ikonTopperRevealQueue.slice(0, ikonTopperRevealIndex).map(function(stage){
                const student = toppers[stage.index] || {};
                return [stage.rank, student.regNo, student.studentName,
                    student.course, student.percentage, student.photoUrl || ""];
            })
        });

        if(window.ikonTopperCardsSignature !== cardSignature){
            container.innerHTML = "";
            for(let i=0; i<ikonTopperRevealIndex; i++){
                const stage = ikonTopperRevealQueue[i];
                if(stage && toppers[stage.index]){
                    addTopperCard(container, toppers[stage.index], stage.rank, stage.medal);
                }
            }
            window.ikonTopperCardsSignature = cardSignature;
        }

        message.style.display = available.length === 0 ? "block" : "none";
        if(available.length === 0){
            message.textContent = "The topper announcement will begin shortly.";
        }

        const button = document.getElementById("revealNextTopperBtn");
        const hint = document.getElementById("topperRevealHint");
        const next = ikonTopperRevealQueue[ikonTopperRevealIndex];
        if(button){
            button.style.display = available.length ? "inline-flex" : "none";
            button.disabled = !next;
            setTopperRevealButton(next ? ("REVEAL " + next.rank + " PLACE") : "ALL TOPPERS REVEALED", !next);
        }
        if(hint){
            hint.textContent = next
                ? ("Next announcement: " + next.rank + " PLACE")
                : (available.length ? "All announced toppers are now revealed." : "Winners will appear here when published.");
        }
        updateTopperAdminControls(data);
        updateTopperRevealSteps();
    }
    window.renderTopperAnnouncement = renderTopperAnnouncement;

    // Individual soothing intro signatures for each topper rank. These are
    // intentionally separate from the result-table fanfare.
    function playIkonTopperRankSound(rank){
        try{
            prepareIkonResultAudio();
            const ctx = ikonResultAudioContext;
            if(!ctx) return;
            if(ctx.state === "suspended") ctx.resume().catch(function(){});

            const key = String(rank || "").toUpperCase();
            const start = ctx.currentTime + 0.06;
            const master = ctx.createGain();
            master.gain.setValueAtTime(0.82, start);
            master.connect(ctx.destination);

            // Each rank has its own melody and tone character:
            // 3rd = warm, gentle two-note bell; 2nd = airy rising glass notes;
            // 1st = fuller, brighter ceremonial intro.
            const styles = {
                "3RD": {type:"sine", notes:[
                    {f:392.00,t:0.00,d:0.82,v:0.23},
                    {f:523.25,t:0.34,d:1.05,v:0.27},
                    {f:783.99,t:0.38,d:0.78,v:0.075}
                ], pad:[196.00,261.63]},
                "2ND": {type:"triangle", notes:[
                    {f:440.00,t:0.00,d:0.62,v:0.19},
                    {f:554.37,t:0.24,d:0.72,v:0.22},
                    {f:659.25,t:0.50,d:0.82,v:0.24},
                    {f:880.00,t:0.76,d:0.92,v:0.18}
                ], pad:[220.00,329.63]},
                "1ST": {type:"sine", notes:[
                    {f:523.25,t:0.00,d:0.60,v:0.20},
                    {f:659.25,t:0.20,d:0.70,v:0.22},
                    {f:783.99,t:0.42,d:0.82,v:0.24},
                    {f:1046.50,t:0.68,d:1.18,v:0.26}
                ], pad:[261.63,392.00,523.25]}
            };
            const style = styles[key.startsWith("3RD") ? "3RD" : key.startsWith("2ND") ? "2ND" : "1ST"];

            function playTone(freq, at, length, volume, type, detune){
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                const filter = ctx.createBiquadFilter();
                osc.type = type;
                osc.frequency.setValueAtTime(freq, at);
                if(detune) osc.detune.setValueAtTime(detune, at);
                filter.type = "lowpass";
                filter.frequency.setValueAtTime(type === "triangle" ? 3600 : 3000, at);
                gain.gain.setValueAtTime(0.0001, at);
                gain.gain.exponentialRampToValueAtTime(volume, at + 0.045);
                gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume * 0.42), at + length * 0.55);
                gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
                osc.connect(filter);
                filter.connect(gain);
                gain.connect(master);
                osc.start(at);
                osc.stop(at + length + 0.025);
            }

            // Soft sustained harmony gives the notes a calm intro feel.
            style.pad.forEach(function(freq, i){
                playTone(freq, start + 0.02, 1.65, 0.055, "sine", i ? 4 : -4);
            });
            style.notes.forEach(function(note){
                playTone(note.f, start + note.t, note.d, note.v, style.type, 0);
                // A very quiet octave shimmer adds presence without harshness.
                if(key.startsWith("1ST") || key.startsWith("2ND")){
                    playTone(note.f * 2, start + note.t + 0.015, note.d * 0.72, note.v * 0.16, "sine", 0);
                }
            });
            master.gain.setValueAtTime(0.82, start + 0.02);
            master.gain.setValueAtTime(0.82, start + 1.35);
            master.gain.exponentialRampToValueAtTime(0.0001, start + 2.15);
            setTimeout(function(){ try{ master.disconnect(); }catch(e){} }, 2600);
        }catch(error){ console.warn("Topper rank sound playback failed:", error); }
    }

    window.revealNextTopper = function(){
        if(ikonTopperRevealIndex >= ikonTopperRevealQueue.length) return;
        const stage = ikonTopperRevealQueue[ikonTopperRevealIndex];
        const data = window.ikonLatestTopperData;
        if(!data || !data.toppers || !data.toppers[stage.index]) return;

        const container = document.getElementById("topperCards");
        if(!container) return;
        addTopperCard(container, data.toppers[stage.index], stage.rank, stage.medal);
        // Each topper rank gets its own short sound; the result-table fanfare is untouched.
        playIkonTopperRankSound(stage.rank);
        ikonTopperRevealIndex++;

        const button = document.getElementById("revealNextTopperBtn");
        const hint = document.getElementById("topperRevealHint");
        const next = ikonTopperRevealQueue[ikonTopperRevealIndex];
        if(button){
            button.disabled = !next;
            setTopperRevealButton(next ? ("REVEAL " + next.rank + " PLACE") : "ALL TOPPERS REVEALED", !next);
        }
        if(hint){
            hint.textContent = next
                ? ("Next announcement: " + next.rank + " PLACE")
                : "All announced toppers are now revealed. Congratulations to our achievers!";
        }
        updateTopperRevealSteps();
    };

    function updateTopperAdminControls(data){
        const panel = document.getElementById("topperAdminControls");
        if(!panel) return;
        const enabled = !!(data && data.adminControlsEnabled) &&
            typeof isAdminMode !== "undefined" && isAdminMode === true &&
            typeof adminToken !== "undefined" && !!adminToken;
        panel.style.display = enabled ? "block" : "none";
        if(!enabled) return;
        const states = [
            ["publish3rdTopperBtn", !!data.publish3rd, "Publish 3rd Place", "3rd Place Published ✓"],
            ["publish2ndTopperBtn", !!data.publish2nd, "Publish 2nd Place", "2nd Place Published ✓"],
            ["publish1stTopperBtn", !!data.publish1st, "Publish 1st Place", "1st Place Published ✓"]
        ];
        states.forEach(function(item){
            const button = document.getElementById(item[0]);
            if(!button) return;
            button.textContent = item[1] ? item[3] : item[2];
            button.disabled = item[1];
            button.style.opacity = item[1] ? ".65" : "1";
            button.style.cursor = item[1] ? "default" : "pointer";
        });
    }

    window.updateTopperAdminControls = updateTopperAdminControls;

    window.publishTopperRank = async function(rank){
        if(typeof isAdminMode === "undefined" || isAdminMode !== true || !adminToken){
            alert("Please verify Admin first. Your existing Admin session is required.");
            return;
        }
        const buttonId = rank === "3" ? "publish3rdTopperBtn" : rank === "2" ? "publish2ndTopperBtn" : "publish1stTopperBtn";
        const button = document.getElementById(buttonId);
        if(button) button.disabled = true;
        try{
            const url = SCRIPT_URL + "?action=publishTopper&rank=" + encodeURIComponent(rank) +
                "&adminToken=" + encodeURIComponent(adminToken) + "&_=" + Date.now();
            const response = await fetch(url, {cache:"no-store"});
            if(!response.ok) throw new Error("Server error: " + response.status);
            const result = await response.json();
            if(result.status === "UNAUTHORIZED"){
                isAdminMode = false;
                adminToken = "";
                throw new Error(result.message || "Admin session expired. Verify again.");
            }
            if(result.status !== "SUCCESS") throw new Error(result.message || "Unable to publish topper.");
            const status = document.getElementById("topperAdminStatus");
            if(status) status.textContent = result.message;
            const refresh = await fetch(SCRIPT_URL + "?action=resultPublication&_=" + Date.now(), {cache:"no-store"});
            const data = await refresh.json();
            if(data && data.status === "SUCCESS"){
                renderTopperAnnouncement(data);
                updateTopperAdminControls(data);
            }
            alert(result.message);
        }catch(error){
            alert(error.message || "Topper publish failed.");
        }finally{
            if(button) button.disabled = false;
        }
    };

    window.openResultVerifyPage = function(event){
        if(event){
            event.preventDefault();
            event.stopPropagation();
        }

        // Prime the browser audio engine directly inside the user's click gesture.
        if(typeof window.prepareIkonResultAudio === "function") window.prepareIkonResultAudio();

        if(typeof SCRIPT_URL === "undefined" || !SCRIPT_URL){
            alert("Result settings connection is not configured.");
            return;
        }

        fetch(SCRIPT_URL + "?action=resultPublication&_=" + Date.now(), {cache:"no-store"})
        .then(function(response){
            if(!response.ok) throw new Error("Server Error: " + response.status);
            return response.json();
        })
        .then(function(data){
            if(!data || data.status !== "SUCCESS"){
                throw new Error((data && data.message) || "Unable to read result settings.");
            }

            if(!data.resultLive){
                // B19 NO: keep the existing waiting page.
                showResultControlPage("resultComingSoonPage");
                return;
            }

            // B21 YES has priority: show the original verification form only.
            // Student must enter 16112001 before the normal result list/marksheet flow.
            if(data.verificationOnly === true || String(data.verificationOnly).toUpperCase() === "YES"){
                if(typeof window.showResultControlPage === "function"){
                    window.showResultControlPage("resultVerifyPage");
                }else{
                    const verificationPage = document.getElementById("resultVerifyPage");
                    if(verificationPage){
                        verificationPage.classList.remove("hidden");
                        verificationPage.style.setProperty("display","block","important");
                        verificationPage.style.setProperty("visibility","visible","important");
                        verificationPage.style.setProperty("opacity","1","important");
                    }
                }
                return;
            }

            // B21 NO: countdown first, curtain, RESULT IS LIVE, then public table.
            if(typeof window.prepareIkonResultAudio === "function") window.prepareIkonResultAudio();
            if(typeof window.startResultCurtainFlow === "function"){
                window.startResultCurtainFlow();
            }else{
                throw new Error("Result reveal controller is unavailable.");
            }
        })
        .catch(function(error){
            console.error("Result publication settings error:", error);
            alert("Result settings load nahi ho payi. Internet connection check karke dobara try karein.\n" + error.message);
        });
    };

})();

//====================================================
// ASSIGNMENT ACCESS: Settings!B26
//====================================================
let ikonAssignmentAccessTimer = null;
let ikonAssignmentIsEnabled = false;
// True after a student has been verified and the challenge list is loaded.
// The 5-second access poll must not reopen the registration/PDF cards mid-session.
let ikonAssignmentStudentSessionLoaded = false;

// Server-backed Assignment security.
// Security is temporarily paused only after the student enters the Practical
// task card, because the practical file may need to be created in another app.
// It is automatically restored after every assigned practical file is uploaded.
let ikonAssignmentSecurityActive = false;
let ikonAssignmentAwayTimer = null;
let ikonAssignmentSessionToken = '';
let ikonAssignmentSessionReg = '';
let ikonAssignmentAwayAttempts = 0;
let ikonAssignmentPracticalPhaseActive = false;
const IKON_ASSIGNMENT_GRACE_MS = 5000;
const IKON_ASSIGNMENT_MAX_AWAY_ATTEMPTS = 2;

function ikonAssignmentTokenKey(reg){ return 'IKON_ASSIGNMENT_SESSION_'+String(reg||'').trim().toUpperCase(); }
function ikonAssignmentPracticalPhaseKey(reg){ return 'IKON_ASSIGNMENT_PRACTICAL_PHASE_'+String(reg||'').trim().toUpperCase(); }
function clearIkonAssignmentAwayTimer(){
  if(ikonAssignmentAwayTimer){clearTimeout(ikonAssignmentAwayTimer);ikonAssignmentAwayTimer=null;}
}
function setIkonAssignmentPracticalPhase(active){
  ikonAssignmentPracticalPhaseActive=!!active;
  clearIkonAssignmentAwayTimer();
  try{
    const key=ikonAssignmentPracticalPhaseKey(ikonAssignmentSessionReg);
    if(key){
      if(ikonAssignmentPracticalPhaseActive) sessionStorage.setItem(key,'1');
      else sessionStorage.removeItem(key);
    }
  }catch(e){}
  // During practical creation/upload the focus rule is paused. Once all
  // practical files are submitted, the caller switches this back to false.
}
function ikonAssignmentShowTerminated(){
  ikonAssignmentSecurityActive=false;
  ikonAssignmentStudentSessionLoaded=false;
  clearIkonAssignmentAwayTimer();
  const list=document.getElementById('assignmentList');
  if(list) list.innerHTML='<section style="max-width:700px;margin:35px auto;padding:28px;text-align:center;border:2px solid #dc2626;border-radius:16px;background:#fff1f2;color:#991b1b"><h2>ASSIGNMENT CANCELLED</h2><p>Assignment window se 5 seconds se zyada bahar rehne ke karan aapka attempt cancel ho gaya.</p><p>Aapka pehle se saved progress surakshit hai.</p></section>';
}
async function startIkonAssignmentAwayCheck(reason){
  if(!ikonAssignmentSecurityActive || !ikonAssignmentStudentSessionLoaded ||
     ikonAssignmentPracticalPhaseActive || ikonAssignmentAwayTimer) return;

  ikonAssignmentAwayTimer=setTimeout(async function(){
    ikonAssignmentAwayTimer=null;
    if(ikonAssignmentPracticalPhaseActive || (!document.hidden && document.hasFocus())) return;

    ikonAssignmentAwayAttempts++;
    if(ikonAssignmentAwayAttempts <= IKON_ASSIGNMENT_MAX_AWAY_ATTEMPTS){
      alert('Warning '+ikonAssignmentAwayAttempts+'/'+IKON_ASSIGNMENT_MAX_AWAY_ATTEMPTS+
        ': Assignment window se bahar na jayein. 5 seconds se zyada away rehne par attempt cancel ho jayega.');
      return;
    }

    try{
      await fetch(SCRIPT_URL,{
        method:'POST',
        headers:{'Content-Type':'text/plain;charset=utf-8'},
        body:JSON.stringify({
          action:'assignmentTerminateSession',
          regNo:ikonAssignmentSessionReg,
          sessionToken:ikonAssignmentSessionToken,
          reason:reason||'Away more than 5 seconds'
        })
      });
    }catch(e){ console.error('Assignment termination sync failed',e); }

    ikonAssignmentShowTerminated();
    alert('ASSIGNMENT CANCELLED. Aapka saved progress surakshit hai.');
  },IKON_ASSIGNMENT_GRACE_MS);
}

// Enter practical-work mode as soon as the student interacts with a practical
// task card. This allows switching to Word/Excel/PowerPoint/other apps to make
// the required file. The mode remains active across refreshes until uploads
// are complete and the assignment list is reloaded.
document.addEventListener('click',function(e){
  const card=e.target && e.target.closest ? e.target.closest('.ikon-practical-task-card') : null;
  if(card && ikonAssignmentSecurityActive && ikonAssignmentStudentSessionLoaded){
    setIkonAssignmentPracticalPhase(true);
  }
},true);

// Browser tab/app/window focus events. They are ignored only during practical
// work mode; all other assignment levels retain the 5-second security rule.
document.addEventListener('visibilitychange',function(){
  if(!ikonAssignmentSecurityActive || !ikonAssignmentStudentSessionLoaded || ikonAssignmentPracticalPhaseActive) return;
  if(document.hidden){
    try{sessionStorage.setItem('IKON_ASSIGNMENT_AWAY_AT',String(Date.now()));}catch(e){}
    startIkonAssignmentAwayCheck('Tab hidden');
  }else{
    try{sessionStorage.removeItem('IKON_ASSIGNMENT_AWAY_AT');}catch(e){}
    clearIkonAssignmentAwayTimer();
  }
});
window.addEventListener('blur',function(){
  if(ikonAssignmentSecurityActive && ikonAssignmentStudentSessionLoaded && !ikonAssignmentPracticalPhaseActive)
    startIkonAssignmentAwayCheck('Window lost focus');
});
window.addEventListener('focus',function(){
  if(ikonAssignmentSecurityActive && ikonAssignmentStudentSessionLoaded && !ikonAssignmentPracticalPhaseActive && !document.hidden){
    try{sessionStorage.removeItem('IKON_ASSIGNMENT_AWAY_AT');}catch(e){}
    clearIkonAssignmentAwayTimer();
  }
});

// Attach the active server session token to all Assignment API requests.
(function installIkonAssignmentSessionFetch(){
  if(window.__ikonAssignmentFetchWrapped) return; window.__ikonAssignmentFetchWrapped=true;
  const nativeFetch=window.fetch.bind(window);
  window.fetch=function(resource,options){
    try{
      const url=typeof resource==='string'?resource:(resource&&resource.url)||'';
      if(url.indexOf('action=assignment')>=0 || /action=(checkAssignmentPuzzle)/.test(url)){
        if(ikonAssignmentSessionToken){ const u=new URL(url,location.href); u.searchParams.set('sessionToken',ikonAssignmentSessionToken); if(typeof resource==='string') resource=u.toString(); else resource=new Request(u.toString(),resource); }
      }
      if(options && typeof options.body==='string' && ikonAssignmentSessionToken){
        const body=JSON.parse(options.body);
        if(body && (String(body.action||'').match(/^(submitAssignmentMCQ|completeAssignmentPuzzle|submitBrainBattle|checkBombWire|submitLevel4Riddles|submitLevel3QuickFix|submitLevel3FindError|submitLevel3Shuffle|submitUltimateChampion)$/))) { body.sessionToken=ikonAssignmentSessionToken; options=Object.assign({},options,{body:JSON.stringify(body)}); }
      }
    }catch(e){}
    return nativeFetch(resource,options);
  };
})();

function hideIkonAssignmentStudentEntryCards() {
    const login = document.getElementById('assignmentLoginPanel');
    const info = document.getElementById('assignmentStudentInfo');
    if (login) {
        login.style.setProperty('display', 'none', 'important');
        login.setAttribute('aria-hidden', 'true');
    }
    if (info) {
        info.style.setProperty('display', 'none', 'important');
        info.setAttribute('aria-hidden', 'true');
    }
}

function renderIkonAssignmentAccessWaiting() {
    const login = document.getElementById('assignmentLoginPanel');
    const list = document.getElementById('assignmentList');
    const status = document.getElementById('assignmentStatus');
    let waiting = document.getElementById('ikonAssignmentWaiting');

    if (!waiting) {
        waiting = document.createElement('div');
        waiting.id = 'ikonAssignmentWaiting';
        waiting.style.cssText = 'max-width:620px;margin:8vh auto;padding:42px 24px;text-align:center;background:#fff;border-radius:18px;box-shadow:0 10px 35px rgba(20,40,80,.10);font-size:18px;';
        waiting.innerHTML = '<div style="font-size:48px;margin-bottom:14px;">⏳</div><h2 style="margin:0 0 10px;">Assignment will be available soon</h2><p style="margin:0;color:#64748b;">Please wait. IKON Institute will open the assignment shortly.</p>';
        const portal = document.getElementById('assignmentPortal');
        if (portal) portal.insertBefore(waiting, portal.firstChild);
    }
    waiting.style.display = 'block';
    if (login) login.style.display = 'none';
    if (list) list.style.display = 'none';
    if (status) status.textContent = '';
}

function renderIkonAssignmentAccessOpen() {
    const waiting = document.getElementById('ikonAssignmentWaiting');
    const login = document.getElementById('assignmentLoginPanel');
    const info = document.getElementById('assignmentStudentInfo');
    const list = document.getElementById('assignmentList');
    if (waiting) waiting.style.display = 'none';

    // Do not let the 5-second access-status poll bring the entry cards back
    // after the student has already entered the assignment.
    if (ikonAssignmentStudentSessionLoaded) {
        hideIkonAssignmentStudentEntryCards();
    } else {
        if (login) {
            login.style.removeProperty('display');
            login.removeAttribute('aria-hidden');
        }
        if (info) {
            info.style.setProperty('display', 'none', 'important');
            info.setAttribute('aria-hidden', 'true');
        }
    }
    if (list) list.style.display = '';
}

function checkIkonAssignmentAccess() {
    return fetch(SCRIPT_URL + '?action=assignmentAccessStatus&_=' + Date.now(), {cache:'no-store'})
      .then(r => r.json())
      .then(data => {
          ikonAssignmentIsEnabled = !!(data && data.enabled && data.status === 'ON');
          if (ikonAssignmentIsEnabled) {
              renderIkonAssignmentAccessOpen();
          } else {
              renderIkonAssignmentAccessWaiting();
          }
          return ikonAssignmentIsEnabled;
      })
      .catch(() => {
          ikonAssignmentIsEnabled = false;
          renderIkonAssignmentAccessWaiting();
          return false;
      });
}

function startIkonAssignmentAccessPolling() {
    if (ikonAssignmentAccessTimer) clearInterval(ikonAssignmentAccessTimer);
    checkIkonAssignmentAccess();
    ikonAssignmentAccessTimer = setInterval(checkIkonAssignmentAccess, 5000);
}

//====================================================
// IKON ASSIGNMENT PORTAL - FIXED GLOBAL FUNCTIONS
//====================================================
window.openAssignmentPortal = async function(){
    // Ask for the password before opening the existing Assignment Portal.
    const enteredPassword = window.prompt('Enter Assignment Password:');
    if (enteredPassword === null) return;

    const assignmentButton = document.getElementById('assignmentHomeBtn');
    if (assignmentButton) assignmentButton.disabled = true;

    try {
        const passwordResponse = await fetch(SCRIPT_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({
                action: 'verifyAssignmentPassword',
                password: enteredPassword
            })
        });

        if (!passwordResponse.ok) {
            throw new Error('Server error: ' + passwordResponse.status);
        }

        const passwordResult = await passwordResponse.json();
        if (!passwordResult || passwordResult.success !== true) {
            alert((passwordResult && passwordResult.message) || 'Incorrect password.');
            return;
        }
    } catch (error) {
        console.error('Assignment Password Verification Error:', error);
        alert('Password verify nahi ho paya. Internet connection check karke dobara try karein.');
        return;
    } finally {
        if (assignmentButton) assignmentButton.disabled = false;
    }

    const portal = document.getElementById('assignmentPortal');
    if(!portal){
        alert('Assignment Portal HTML not found.');
        return;
    }

    // Hide the complete exam/login layout (header, branding and login card).
    // Assignment Portal is outside .container in index.html, so it remains visible.
    const mainContainer = document.querySelector('body > .container');
    if(mainContainer){
        if(typeof mainContainer.dataset.assignmentPreviousDisplay === 'undefined'){
            mainContainer.dataset.assignmentPreviousDisplay = mainContainer.style.display || '';
        }
        mainContainer.style.display = 'none';
    }

    // Show Assignment Portal as a standalone full-page screen.
    portal.style.display = 'block';
    // A fresh portal visit starts at student registration.
    ikonAssignmentStudentSessionLoaded = false;
    ikonAssignmentSecurityActive = false;
    ikonAssignmentFocusWarnings = 0;
    clearIkonAssignmentAwayTimer();
    // Restore the student access panel for the new visit; keep the result card hidden.
    const accessPanel = document.getElementById('assignmentLoginPanel');
    const studentInfoPanel = document.getElementById('assignmentStudentInfo');
    if (accessPanel) {
        accessPanel.style.removeProperty('display');
        accessPanel.removeAttribute('aria-hidden');
    }
    if (studentInfoPanel) {
        studentInfoPanel.style.setProperty('display', 'none', 'important');
        studentInfoPanel.setAttribute('aria-hidden', 'true');
    }
    renderIkonAssignmentAccessWaiting();
    startIkonAssignmentAccessPolling();
    portal.style.visibility = 'visible';
    portal.style.width = '100%';
    portal.style.maxWidth = 'none';
    portal.style.minHeight = '100vh';
    portal.style.boxSizing = 'border-box';
    portal.style.margin = '0';
    portal.style.padding = '24px clamp(14px, 3vw, 40px)';
    portal.style.borderRadius = '0';
    portal.style.boxShadow = 'none';
    document.body.style.background = '#f4f7fc';
    window.scrollTo({top:0, behavior:'smooth'});
};

window.closeAssignmentPortal = function(){
    ikonAssignmentSecurityActive = false;
    ikonAssignmentStudentSessionLoaded = false;
    clearIkonAssignmentAwayTimer();
    if (ikonAssignmentAccessTimer) {
        clearInterval(ikonAssignmentAccessTimer);
        ikonAssignmentAccessTimer = null;
    }
    const portal = document.getElementById('assignmentPortal');
    if(portal) portal.style.display = 'none';

    const mainContainer = document.querySelector('body > .container');
    if(mainContainer){
        const previousDisplay = mainContainer.dataset.assignmentPreviousDisplay;
        mainContainer.style.display = previousDisplay || '';
        delete mainContainer.dataset.assignmentPreviousDisplay;
    }

    document.body.style.background = '';
    window.scrollTo({top:0, behavior:'smooth'});
};

window.loadAssignmentsForStudent = function(){
    if (!ikonAssignmentIsEnabled) {
        checkIkonAssignmentAccess();
        renderIkonAssignmentAccessWaiting();
        return;
    }
    const input=document.getElementById('assignmentRegNo');
    const reg=(input&&input.value?input.value:'').trim().toUpperCase();
    const status=document.getElementById('assignmentStatus');
    if(!reg){if(status)status.textContent='Registration Number enter karein.';return;}
    if(status)status.textContent='Loading weekly challenges...';
    const base=SCRIPT_URL;
    const savedToken=(()=>{try{return sessionStorage.getItem(ikonAssignmentTokenKey(reg))||'';}catch(e){return '';}})();
    const savedAwayAt=(()=>{try{return Number(sessionStorage.getItem('IKON_ASSIGNMENT_AWAY_AT')||0);}catch(e){return 0;}})();
    fetch(base,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'assignmentStartSession',regNo:reg,sessionToken:savedToken,awayAt:savedAwayAt})})
    .then(r=>r.json()).then(session=>{
      if(!session || !session.success) throw new Error((session&&session.message)||'Assignment session locked. Admin se retry permission lein.');
      ikonAssignmentSessionToken=session.sessionToken; ikonAssignmentSessionReg=reg;
      try{ikonAssignmentPracticalPhaseActive=sessionStorage.getItem(ikonAssignmentPracticalPhaseKey(reg))==='1';}catch(e){ikonAssignmentPracticalPhaseActive=false;}
      try{sessionStorage.setItem(ikonAssignmentTokenKey(reg),session.sessionToken);sessionStorage.removeItem('IKON_ASSIGNMENT_AWAY_AT');}catch(e){}
      return Promise.all([
        fetch(base+'?action=assignmentList&regNo='+encodeURIComponent(reg)+'&_='+Date.now(),{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('Server error '+r.status);return r.json();}),
        fetch(base+'?action=assignmentChallenge&regNo='+encodeURIComponent(reg)+'&_='+Date.now(),{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('Server error '+r.status);return r.json();})
      ]);
    }).then(([data,challengeData])=>{
      if ((data && data.status === 'ASSIGNMENT_WAITING') || (challengeData && challengeData.status === 'ASSIGNMENT_WAITING')) {
        ikonAssignmentIsEnabled = false;
        renderIkonAssignmentAccessWaiting();
        return;
      }
      if(!data.success)throw new Error(data.message||'Student record not found.');
      if(!challengeData.success)throw new Error(challengeData.message||'Weekly challenge load nahi hua.');
      ikonAssignmentStudentSessionLoaded = true;
      const login=document.getElementById('assignmentLoginPanel');
      if(login) {
        login.style.setProperty('display', 'none', 'important');
        login.setAttribute('aria-hidden', 'true');
      }
      // Once the student record is verified and the assignment challenge is loaded,
      // keep the registration and result-download panels out of the active test view.
      // They are restored only when the Assignment Portal is opened again.
      const studentAccessInfo=document.getElementById('assignmentStudentInfo');
      if(studentAccessInfo) {
        studentAccessInfo.style.setProperty('display', 'none', 'important');
        studentAccessInfo.setAttribute('aria-hidden', 'true');
      }
      // Remove only the decorative person/avatar icon from the Assignment Portal student header.
      // Keep the student name, registration number, course and existing layout unchanged.
      if(!document.getElementById('ikonAssignmentStudentIconFix')){
        const iconFix=document.createElement('style');
        iconFix.id='ikonAssignmentStudentIconFix';
        iconFix.textContent=`
          #assignmentStudentInfo::before,
          #assignmentStudentInfo::after,
          #assignmentStudentInfo h3::before,
          #assignmentStudentInfo h3::after,
          #assignmentStudentInfo .student-avatar,
          #assignmentStudentInfo .student-icon,
          #assignmentStudentInfo .avatar,
          #assignmentStudentInfo .fa-user,
          #assignmentStudentInfo .lucide-user,
          #assignmentStudentInfo [data-lucide="user"] {
            content: none !important;
            display: none !important;
          }
        `;
        document.head.appendChild(iconFix);
      }
      // Active assignment view: hide the complete student info / result-PDF card.
      // It is restored only when the portal is opened again before student verification.
      const info=document.getElementById('assignmentStudentInfo');
      if(info){
        info.innerHTML='';
        info.style.setProperty('display', 'none', 'important');
        info.setAttribute('aria-hidden','true');
      }
      const list=document.getElementById('assignmentList');if(!list)throw new Error('Assignment list container not found.');
      list.innerHTML='';
      const rawChallenges=Array.isArray(challengeData.challenges)?challengeData.challenges:[];
      const seenChallengeKeys=new Set();
      const challenges=rawChallenges.filter(ch=>{const key=String(ch.paper||'').toUpperCase().replace(/[^A-Z0-9]/g,'')+'||'+String(ch.challengeId||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(seenChallengeKeys.has(key))return false;seenChallengeKeys.add(key);return true;});
      const practical=Array.isArray(data.assignments)?data.assignments:[];
      const allPracticalUploaded = practical.length > 0 && practical.every(a =>
        a.uploaded === true || ['PENDING','PENDING REVIEW','PENDING_REVIEW','UNDER REVIEW','APPROVED'].includes(String(a.status||'').trim().toUpperCase())
      );
      if(allPracticalUploaded) setIkonAssignmentPracticalPhase(false);
      if(!challenges.length){
        const p=document.createElement('p');p.textContent='Abhi koi weekly challenge available nahi hai.';list.appendChild(p);
      } else {
        challenges.forEach(ch=>renderIkonWeeklyChallenge(ch,practical,reg,list));
      }
      // Activate assignment focus security only after successful student/challenge
      // data load and after the question/challenge cards have been rendered.
      ikonAssignmentSecurityActive = list.children.length > 0 && challenges.length > 0 && !ikonAssignmentPracticalPhaseActive;
      if(status)status.textContent='';
    }).catch(err=>{if(status)status.textContent='Could not load assignments: '+err.message;});
};

function renderIkonAllLevelsCongrats(studentName, container){
  container.innerHTML = '';
  const screen = document.createElement('section');
  screen.setAttribute('role','status');
  screen.setAttribute('aria-live','polite');
  screen.style.cssText = [
    'position:fixed','inset:0','z-index:999999','display:flex',
    'align-items:center','justify-content:center','overflow:hidden',
    'padding:24px','box-sizing:border-box',
    'background:radial-gradient(circle at 50% 35%,#263d78 0%,#101a3a 48%,#080e20 100%)',
    'color:#fff','text-align:center'
  ].join(';');

  const confetti = document.createElement('div');
  confetti.setAttribute('aria-hidden','true');
  confetti.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none';
  const colors = ['#facc15','#60a5fa','#f472b6','#34d399','#fb923c','#c4b5fd'];
  for(let i=0;i<64;i++){
    const bit=document.createElement('i');
    const left=(i*37)%100;
    const delay=(i%17)*-0.7;
    const duration=4+(i%5);
    bit.style.cssText=[
      'position:absolute','top:-12px','left:'+left+'%',
      'width:'+(6+(i%5))+'px','height:'+(9+(i%7))+'px',
      'background:'+colors[i%colors.length],
      'border-radius:'+(i%2?'50%':'2px'),
      'opacity:.9','transform:rotate('+(i*29%180)+'deg)',
      'animation:ikonCongratsFall '+duration+'s '+delay+'s linear infinite'
    ].join(';');
    confetti.appendChild(bit);
  }

  const style=document.createElement('style');
  style.textContent='@keyframes ikonCongratsFall{0%{transform:translateY(-20px) rotate(0deg);opacity:0}10%{opacity:1}100%{transform:translateY(110vh) rotate(720deg);opacity:.85}}@keyframes ikonCongratsPop{0%{transform:scale(.75);opacity:0}100%{transform:scale(1);opacity:1}}';
  const content=document.createElement('div');
  content.style.cssText='position:relative;z-index:2;width:min(680px,100%);padding:clamp(28px,6vw,58px) 22px;border:1px solid rgba(255,255,255,.2);border-radius:28px;background:rgba(255,255,255,.09);box-shadow:0 24px 80px rgba(0,0,0,.35);backdrop-filter:blur(8px);animation:ikonCongratsPop .65s ease-out both';

  const trophy=document.createElement('div');
  trophy.textContent='🏆';
  trophy.style.cssText='font-size:clamp(64px,12vw,100px);line-height:1.2;margin-bottom:16px;filter:drop-shadow(0 8px 18px rgba(250,204,21,.3))';
  const heading=document.createElement('h1');
  heading.textContent='CONGRATULATIONS!';
  heading.style.cssText='margin:0 0 14px;font-size:clamp(30px,6vw,54px);font-weight:900;letter-spacing:1px;line-height:1.1;color:#fde68a';
  const message=document.createElement('p');
  message.textContent='You have successfully completed all levels!';
  message.style.cssText='margin:0;font-size:clamp(16px,2.5vw,22px);line-height:1.6;color:#f8fafc';
  const sub=document.createElement('p');
  sub.textContent='IKON ULTIMATE CHAMPION';
  sub.style.cssText='margin:22px 0 0;font-size:13px;font-weight:800;letter-spacing:3px;color:#bfdbfe';
  content.append(trophy,heading,message,sub);
  screen.append(style,confetti,content);
  container.appendChild(screen);
}

function ikonAssignmentPost(payload){
  return fetch(SCRIPT_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload),redirect:'follow'})
    .then(async r=>{
      const t=await r.text();
      let d;
      try{d=JSON.parse(t);}catch(e){throw new Error('Server ne JSON response nahi diya. Apps Script deployment URL/version check karein. Response: '+String(t||'').slice(0,180));}
      if(!r.ok)throw new Error('Server error '+r.status+': '+(d.message||'Request failed'));
      if(!d || d.success!==true)throw new Error((d&&d.message)||'Upload request failed.');
      return d;
    });
}
function ikonAssignmentPaperKey(value){
  const key=String(value||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(['WORD','MSWORD','MICROSOFTWORD','OFFICE','MSOFFICE','MICROSOFTOFFICE'].includes(key))return 'MSOFFICE';
  return key;
}
function ikonAssignmentSamePaper(a,b){
  const x=ikonAssignmentPaperKey(a),y=ikonAssignmentPaperKey(b);
  return !!x&&!!y&&(x===y||x.endsWith(y)||y.endsWith(x));
}

function isIkonPracticalUploaded(a) {
  const status = String(a.status || '')
    .trim()
    .toUpperCase();

  return a.uploaded === true ||
    [
      'UNDER REVIEW',
      'PENDING REVIEW',
      'APPROVED',
      'REVISION',
      'REJECTED',
      'CORRECTION REQUIRED'
    ].includes(status);
}

function level3DoneForDesign(practical, progress) {
  const tasks = Array.isArray(practical) ? practical : [];
  // Unlock after every assigned practical has a submitted file; admin marks
  // and review can be completed later in the evening.
  const allAssignedSubmitted = tasks.length === 0 || tasks.every(a =>
    a.uploaded === true || ['UNDER REVIEW','PENDING REVIEW','APPROVED'].includes(String(a.status || '').trim().toUpperCase())
  );
  return !!(progress && progress.level3FindErrorComplete && progress.level3ShuffleComplete) && allAssignedSubmitted;
}

function renderIkonCompletedChallengeLeaderboard(ch,reg,container){
  const key=String(ch.paper||'').trim().toUpperCase().replace(/[^A-Z0-9]/g,'')+'||'+String(ch.challengeId||'').trim().toUpperCase();
  if(Array.from(container.querySelectorAll('.ikon-live-weekly-leaderboard')).some(el=>el.dataset.challengeKey===key)) return;
  if(!document.getElementById('ikon-leaderboard-professional-style')){
    const css=document.createElement('style');css.id='ikon-leaderboard-professional-style';
    css.textContent=`
      .ikon-live-weekly-leaderboard{display:block!important;float:none!important;grid-column:1/-1!important;width:100%!important;max-width:1120px!important;box-sizing:border-box!important;margin:22px auto!important;padding:clamp(18px,3vw,30px)!important;border-radius:20px!important;background:linear-gradient(135deg,#102344 0%,#1c3762 58%,#244b70 100%)!important;color:#f8fbff!important;box-shadow:0 18px 42px rgba(15,35,70,.18)!important;overflow:hidden}
      .ikon-live-weekly-leaderboard h3{font-size:clamp(21px,3vw,29px)!important;line-height:1.2!important;margin:0 0 8px!important;font-weight:900!important;letter-spacing:.1px}
      .ikon-live-weekly-leaderboard .score-sub{font-size:14px!important;color:#d7e6ff!important;margin:0 0 18px!important;line-height:1.5}
      .ikon-live-weekly-leaderboard .ikon-final-score-tiles{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:12px!important;margin:16px 0 20px!important}
      .ikon-live-weekly-leaderboard .ikon-final-score-tile{background:rgba(255,255,255,.10)!important;border:1px solid rgba(219,234,254,.24)!important;border-radius:14px!important;padding:15px 12px!important;text-align:center!important;min-width:0}
      .ikon-live-weekly-leaderboard .ikon-final-score-tile small{display:block!important;font-size:11px!important;letter-spacing:.7px!important;color:#c7dcff!important;font-weight:800!important}
      .ikon-live-weekly-leaderboard .ikon-final-score-tile strong{display:block!important;font-size:clamp(21px,3vw,29px)!important;color:#fff!important;margin-top:6px!important;font-weight:900!important}
      .ikon-live-weekly-leaderboard .ikon-final-score-table{width:100%!important;border-collapse:separate!important;border-spacing:0!important;background:#fff!important;color:#142544!important;border-radius:13px!important;overflow:hidden!important;margin:0!important;font-size:14px!important}
      .ikon-live-weekly-leaderboard .ikon-final-score-table th{background:#e8f0fb!important;color:#203b63!important;font-size:11px!important;letter-spacing:.55px!important;text-align:left!important;padding:14px 13px!important;white-space:nowrap}
      .ikon-live-weekly-leaderboard .ikon-final-score-table td{padding:14px 13px!important;border-bottom:1px solid #e7edf5!important;color:#253650!important;font-size:14px!important}
      .ikon-live-weekly-leaderboard .ikon-final-score-table tr:last-child td{border-bottom:0!important}
      .ikon-live-weekly-leaderboard .ikon-final-score-table tr.is-me{background:#e7f8f2!important;font-weight:900!important}
      .ikon-live-weekly-leaderboard .ikon-final-score-table tr.is-me td{color:#075b46!important}
      .ikon-live-weekly-leaderboard .ikon-final-score-note{font-size:12px!important;line-height:1.6!important;color:#d4e3fa!important;margin:15px 0 0!important}
      @media(max-width:600px){.ikon-live-weekly-leaderboard{padding:16px!important;margin:12px auto!important}.ikon-live-weekly-leaderboard .ikon-final-score-tiles{gap:7px!important}.ikon-live-weekly-leaderboard .ikon-final-score-tile{padding:12px 6px!important}.ikon-live-weekly-leaderboard .ikon-final-score-table th,.ikon-live-weekly-leaderboard .ikon-final-score-table td{padding:10px 8px!important;font-size:12px!important}.ikon-live-weekly-leaderboard .ikon-final-score-table{min-width:520px!important}.ikon-live-weekly-leaderboard .ikon-leaderboard-table-wrap{overflow-x:auto!important;border-radius:13px!important}}
    `;document.head.appendChild(css);
  }
  const panel=document.createElement('section');
  panel.dataset.challengeKey=key;
  panel.className='ikon-final-scoreboard ikon-live-weekly-leaderboard';
  panel.dataset.challenge=String(ch.challengeId||'');
  panel.style.cssText='display:block;float:none;grid-column:1/-1;width:100%;max-width:1120px;margin:22px auto;padding:clamp(18px,3vw,30px);border-radius:20px;background:linear-gradient(135deg,#102344,#244b70);color:#f8fafc;box-sizing:border-box;box-shadow:0 18px 42px rgba(15,35,70,.18)';
  const title=document.createElement('h3');title.textContent='🏆 WEEKLY CHALLENGE · LIVE LEADERBOARD';
  const sub=document.createElement('p');sub.className='score-sub';sub.textContent='Paper: '+ch.paper+' · Challenge: '+ch.challengeId+' · Leaderboard: 45 Marks';
  panel.append(title,sub);
  const status=document.createElement('p');status.textContent='Loading same-paper students, marks and ranks...';panel.appendChild(status);
  container.appendChild(panel);
  const url=SCRIPT_URL+'?action=assignmentFinalLeaderboard&regNo='+encodeURIComponent(reg)+'&paper='+encodeURIComponent(ch.paper)+'&challengeId='+encodeURIComponent(ch.challengeId)+'&_='+Date.now();
  fetch(url,{cache:'no-store'}).then(r=>r.json()).then(d=>{
    if(!d.success){
      // No assigned weekly challenge means no leaderboard screen for this student.
      panel.remove();
      const msg=String(d.message||'');
      if(/assign|challenge/i.test(msg)) return;
      throw new Error(msg||'Leaderboard load nahi hua.');
    }
    status.remove();
    // Render only after backend confirms this registration has an assigned challenge.
    if(!panel.isConnected) container.appendChild(panel);
    const me=d.leaderboard&&d.leaderboard.me||{};
    const tiles=document.createElement('div');tiles.className='ikon-final-score-tiles';
    [['YOUR RANK',me.rank?'#'+me.rank:'—'],['YOUR MARKS',(d.score||0)+' / '+(d.total||0)],['PERCENTAGE',(d.percentage||0)+'%']].forEach(pair=>{
      const tile=document.createElement('div');tile.className='ikon-final-score-tile';
      const small=document.createElement('small');small.textContent=pair[0];
      const strong=document.createElement('strong');strong.textContent=String(pair[1]);
      tile.append(small,strong);tiles.appendChild(tile);
    });
    panel.appendChild(tiles);
    const tableWrap=document.createElement('div');tableWrap.className='ikon-leaderboard-table-wrap';
    const table=document.createElement('table');table.className='ikon-final-score-table';
    const thead=document.createElement('thead'),hr=document.createElement('tr');
    ['RANK','STUDENT NAME','MARKS / 45','PERCENTAGE'].forEach(x=>{const th=document.createElement('th');th.textContent=x;hr.appendChild(th);});
    thead.appendChild(hr);table.appendChild(thead);
    const tbody=document.createElement('tbody'),rows=d.leaderboard&&Array.isArray(d.leaderboard.rows)?d.leaderboard.rows:[];
    rows.forEach(row=>{
      const tr=document.createElement('tr');if(row.isCurrent)tr.className='is-me';
      [row.rank?'#'+row.rank:'—',row.name||'Student',(row.score||0)+' / '+(row.total||0),(row.percentage||0)+'%'].forEach(v=>{const td=document.createElement('td');td.textContent=String(v);tr.appendChild(td);});
      tbody.appendChild(tr);
    });
    if(!rows.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=4;td.textContent='Is paper/challenge ke students abhi assign nahi hue.';tr.appendChild(td);tbody.appendChild(tr);}
    table.appendChild(tbody);tableWrap.appendChild(table);panel.appendChild(tableWrap);
    const note=document.createElement('p');note.className='ikon-final-score-note';note.textContent='Same paper + same Challenge ID ke sabhi assigned students. Total 45 marks mein se hai: MCQ 10, Word Find 10, Find Error 5, Shuffle 10 aur Paheli 10. Practical Upload (40) aur Define (15) ke admin marks include nahi hain.';
    panel.appendChild(note);
  }).catch(err=>{
    console.error('Weekly leaderboard:',err);
    status.textContent='Leaderboard load error: '+String(err && err.message || err)+'. Page refresh karke dobara try karein.';
    status.style.cssText='display:block;color:#fee2e2;background:rgba(127,29,29,.35);padding:12px;border-radius:10px;font-weight:800;line-height:1.5';
    const retry=document.createElement('button');
    retry.type='button';retry.textContent='RETRY LEADERBOARD';retry.className='ikon-final-back';
    retry.onclick=()=>{panel.remove();renderIkonCompletedChallengeLeaderboard(ch,reg,container);};
    panel.appendChild(retry);
    if(!panel.isConnected) container.appendChild(panel);
  });
}
function renderIkonWeeklyChallenge(ch,allPractical,reg,container){
  const challengeKey=String(ch.paper||'').trim().toUpperCase().replace(/[^A-Z0-9]/g,'')+'||'+String(ch.challengeId||'').trim().toUpperCase();
  if(Array.from(container.querySelectorAll('.ikon-live-weekly-leaderboard')).some(el=>el.dataset.challengeKey===challengeKey)) return;
  // Leaderboard is a final screen only. Until every student task is submitted,
  // keep the original five-level question flow visible and do not render it.
  const progressState=ch.progress||{};
  const expectedWords=Number(ch.level2QuestionCount||15);
  const puzzleCompleteForGate=(progressState.level2Words||[]).length>=expectedWords;
  const practicalForChallenge=(allPractical||[]).filter(a=>
    String(a.challengeId||'').trim().toUpperCase()===String(ch.challengeId||'').trim().toUpperCase() &&
    ikonAssignmentSamePaper(a.paper,ch.paper)
  );
  // Practical upload completion is based on file submission, not admin review.
  // PENDING / UNDER REVIEW / SUBMITTED / APPROVED all mean the student has uploaded.
  const practicalDone=Array.isArray(practicalForChallenge) &&
    new Set(practicalForChallenge.map(a=>String(a.id||'').trim())).size===practicalForChallenge.length &&
    practicalForChallenge.every(a=>['PENDING','PENDING_REVIEW','UNDER REVIEW','SUBMITTED','APPROVED'].includes(String(a.status||'').trim().toUpperCase()));
  const quickFixDone=!!progressState.level3Complete;
  const level3CompleteForGate=quickFixDone && practicalDone;
  const level5Submitted=!!(progressState.level5Complete||progressState.level5Pending);
  const allLevelsSubmitted=!!progressState.level1Complete && puzzleCompleteForGate && level3CompleteForGate &&
    !!progressState.level4Complete && level5Submitted;
  if(allLevelsSubmitted){
    // Remove the question-flow card if it was already rendered, then show the
    // final leaderboard once. Practical and Level 5 marks remain excluded.
    const oldCard=container.querySelector('.ikon-weekly-shell[data-challenge-key="'+challengeKey.replace(/"/g,'')+'"]');
    if(oldCard) oldCard.remove();
    renderIkonCompletedChallengeLeaderboard(ch,reg,container);
    return;
  }

if(!document.getElementById('ikon-weekly-readable-levels')){
 const st=document.createElement('style');st.id='ikon-weekly-readable-levels';
 st.textContent=`
/* GLOBAL LEVEL READABILITY */
.ikon-weekly-shell .ikon-level-panel h4{font-size:clamp(21px,2.5vw,25px)!important;line-height:1.4!important}
.ikon-weekly-shell .ikon-level-panel p{font-size:17px!important;line-height:1.7!important}
.ikon-weekly-shell .ikon-level-panel small{font-size:14px!important;line-height:1.55!important}
/* OBJECTIVE MCQ: clear question and large clickable options */
.ikon-weekly-shell .ikon-mcq-question{padding:16px 14px!important;margin:12px 0!important;border:1px solid #d9e4f2!important;border-radius:13px!important;background:#f8fbff!important}
.ikon-weekly-shell .ikon-mcq-question>p{font-size:clamp(20px,2.3vw,23px)!important;font-weight:850!important;line-height:1.6!important;margin:0 0 13px!important;color:#17365f!important}
.ikon-weekly-shell .ikon-mcq-question label{display:flex!important;align-items:flex-start!important;gap:10px!important;padding:11px 13px!important;margin:8px 0!important;border:1px solid #dce5f0!important;border-radius:10px!important;background:#fff!important;font-size:clamp(18px,2vw,20px)!important;font-weight:650!important;line-height:1.55!important;min-height:48px!important}
.ikon-weekly-shell .ikon-mcq-question label input[type=radio]{width:20px!important;height:20px!important;min-width:20px!important;margin:3px 2px 0 0!important;accent-color:#1769c2!important}
/* PRACTICAL TASK PROMPTS */
.ikon-weekly-shell .ikon-practical-task-card{padding:17px!important;border-radius:14px!important}
.ikon-weekly-shell .ikon-practical-task-card>b{display:block!important;font-size:19px!important;line-height:1.5!important;font-weight:850!important;color:#1d3c66!important;margin-bottom:10px!important}
.ikon-weekly-shell .ikon-practical-task-card>p{font-size:18px!important;line-height:1.75!important;color:#334155!important;margin:10px 0!important}
.ikon-weekly-shell .ikon-practical-task-card .ikon-practical-file-input{font-size:16px!important;min-height:48px!important}
.ikon-weekly-shell .ikon-practical-task-card .assignmentUploadMsg{font-size:15px!important;line-height:1.5!important}
/* WORD GRID: larger letters, clearer cells and readable question */
.ikon-weekly-shell .ikon-puzzle-question{font-size:15px!important;font-weight:650!important;line-height:1.5!important;color:#17365f!important;margin:14px 0 18px!important}
.ikon-weekly-shell .ikon-puzzle-grid{width:100%!important;max-width:760px!important;gap:4px!important;margin:16px auto!important;grid-template-columns:repeat(var(--ikon-grid-columns,15),minmax(0,1fr))!important}
.ikon-weekly-shell .ikon-puzzle-grid button{font-size:clamp(15px,2.1vw,22px)!important;font-weight:900!important;line-height:1!important;min-width:0!important;min-height:0!important;aspect-ratio:1/1!important;padding:2px!important;border-radius:8px!important;display:flex!important;align-items:center!important;justify-content:center!important;touch-action:none!important}
.ikon-weekly-shell .ikon-puzzle-selection-bar{max-width:680px!important;margin:12px auto!important;padding:12px 15px!important;border-radius:12px!important;background:#eef5ff!important;border:1px solid #c9dcf7!important;display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:8px 14px!important}
.ikon-weekly-shell .ikon-puzzle-selection-bar span{font-size:13px!important;font-weight:850!important;letter-spacing:.06em!important}
.ikon-weekly-shell .ikon-puzzle-selection-bar strong{font-size:clamp(17px,2vw,21px)!important;line-height:1.5!important;letter-spacing:.08em!important}
@media(max-width:600px){
 .ikon-weekly-shell .ikon-puzzle-grid{gap:2px!important;max-width:100%!important}
 .ikon-weekly-shell .ikon-puzzle-grid button{font-size:clamp(11px,2.8vw,16px)!important;border-radius:5px!important;padding:1px!important}
 .ikon-weekly-shell .ikon-puzzle-question{font-size:15px!important;line-height:1.5!important}
 .ikon-weekly-shell .ikon-puzzle-selection-bar strong{font-size:18px!important}
}
/* OTHER GAME LEVELS / WORD GRID / SHUFFLE / RIDDLE / DEFINE */
.ikon-weekly-shell .ikon-game-question{font-size:17px!important;line-height:1.55!important}.ikon-weekly-shell .ikon-level-panel .ikon-puzzle-question{font-size:15px!important;line-height:1.5!important}
.ikon-weekly-shell .ikon-level-panel button{font-size:17px!important;line-height:1.45!important;min-height:44px}
.ikon-quickfix-form input{font-size:17px!important;min-height:50px!important}
@media(max-width:600px){
 .ikon-weekly-shell .ikon-level-panel{padding:15px!important}
 .ikon-weekly-shell .ikon-mcq-question>p{font-size:20px!important}
 .ikon-weekly-shell .ikon-mcq-question label{font-size:18px!important;padding:12px!important}
 .ikon-weekly-shell .ikon-practical-task-card>b{font-size:18px!important}
 .ikon-weekly-shell .ikon-practical-task-card>p{font-size:17px!important}
 .ikon-weekly-shell .ikon-level-panel p{font-size:16px!important}
 .ikon-quickfix-form input{font-size:17px!important}
}`;document.head.appendChild(st);
}

  const card=document.createElement('section');card.className='ikon-mission-card ikon-weekly-shell';card.dataset.challengeKey=challengeKey;card.style.cssText='margin:18px 0;padding:18px;border:1px solid #d8e2f0;border-radius:16px;background:#fff';
  const title=document.createElement('h3');title.className='ikon-weekly-title';title.textContent='🏆 '+ch.challengeId+' · '+ch.paper;card.appendChild(title);
  const p1=ch.progress||{};

  const mcqDone=!!p1.level1Complete, puzzleDone=(p1.level2Words||[]).length>=Number(ch.level2QuestionCount||15);
  const practical=allPractical.filter(a=>String(a.challengeId||'').trim().toUpperCase()===String(ch.challengeId||'').trim().toUpperCase()&&ikonAssignmentSamePaper(a.paper,ch.paper));
  const steps=document.createElement('p');steps.className='ikon-weekly-summary';steps.textContent='Level 1: '+(mcqDone?'Completed':((ch.level1QuestionCount||0)+' MCQs'))+'  |  Level 2: '+(puzzleDone?'Completed':(p1.level2Words||[]).length+'/'+(ch.level2QuestionCount||15)+' words')+'  |  Level 3: '+(ch.level3Unlocked?'Unlocked':'Locked');card.appendChild(steps);
  const progressWrap=document.createElement('div');progressWrap.className='ikon-weekly-progress';
  const progressLabel=document.createElement('div');progressLabel.className='ikon-weekly-progress-label';
  const doneCount=(mcqDone?1:0)+(puzzleDone?1:0)+(level3DoneForDesign(practical,p1)?1:0)+(p1.level4Complete?1:0)+(p1.level5Complete?1:0);
  progressLabel.innerHTML='<span>Challenge progress</span><strong>'+doneCount+' / 5 levels</strong>';
  const track=document.createElement('div');track.className='ikon-weekly-progress-track';
  const fill=document.createElement('span');fill.style.width=(doneCount*20)+'%';track.appendChild(fill);
  progressWrap.append(progressLabel,track);card.appendChild(progressWrap);
  const l1=document.createElement('div');l1.className='ikon-level-panel ikon-level-1';l1.style.cssText='padding:14px;margin:10px 0;border-radius:12px;background:#f5f8ff';
  l1.innerHTML='<h4>LEVEL 1 – Objective Arena</h4><p>'+(Number(ch.level1QuestionCount||0))+' MCQs · Retry allowed · Automatic checking</p>';
  if(mcqDone){const done=document.createElement('b');done.textContent='Completed · Score '+p1.level1Score+' / '+p1.level1Total;l1.appendChild(done);}else renderIkonMcqForm(ch,reg,l1);
  card.appendChild(l1);
  const l2=document.createElement('div');l2.className='ikon-level-panel ikon-level-2';l2.style.cssText='padding:14px;margin:10px 0;border-radius:12px;background:#f7fbf8';
  l2.innerHTML='<h4>LEVEL 2 – Question-Based Word Detective</h4><p>Question padhein aur grid mein answer ko mouse/touch se select karein.</p>';
  if(!mcqDone){const lock=document.createElement('p');lock.textContent='🔒 Level 1 complete karne ke baad unlock hoga.';l2.appendChild(lock);}
  else if(puzzleDone){const done=document.createElement('b');done.textContent='All words found · Level 3 unlocked';l2.appendChild(done);}
  else renderIkonPuzzle(ch,reg,l2,allPractical,container);
  card.appendChild(l2);
  const l3=document.createElement('div');l3.className='ikon-level-panel ikon-level-3';l3.style.cssText='padding:14px;margin:10px 0;border-radius:12px;background:#fff9ef';
  l3.innerHTML='<h4>LEVEL 3 – Find Error & Practical Skill</h4><p>'+practical.length+' practical tasks · Har task ki file alag upload karein. Beginner, Intermediate aur Advanced difficulty ke teeno tasks yahin submit honge. Admin review ke baad marks aur feedback milega.</p>';
  // Find Error MCQ unlocks after Level 1 and Level 2; practical uploads remain below.
  if(!ch.level3Unlocked){const lock=document.createElement('p');lock.textContent='🔒 Level 1 ke sabhi MCQs aur Level 2 ke sabhi words complete karein.';l3.appendChild(lock);}
  else {
    renderIkonLevel3QuickFix(ch,reg,l3);
    renderIkonLevel3Shuffle(ch,reg,l3);
  }
  if(ch.level3Unlocked && !practical.length){const no=document.createElement('p');no.textContent='Is Challenge ID ke liye Assignment Record mein practical tasks nahi mile. Admin se contact karein.';l3.appendChild(no);}
  else practical.forEach((a,index)=>renderIkonPracticalTask(a,reg,l3,index));
  card.appendChild(l3);
  // Unlock Level 4 only when the server confirms all three distinct practical uploads.
 
const level3Done = level3DoneForDesign(practical,p1);
  const l4=document.createElement('div');l4.className='ikon-level-panel ikon-level-4';l4.style.cssText='padding:14px;margin:10px 0;border-radius:12px;background:#f4f1ff';
  l4.classList.add('ikon-level-game-hub','ikon-level-game-battle');
  l4.innerHTML='<div class="ikon-level-game-heading"><span class="ikon-level-game-icon">💣</span><div><small>LEVEL 04 · BOMB DEFUSE</small><h4>BOMB DEFUSE</h4><p>3 minutes mein 5 correct wires cut karke bomb defuse karein.</p></div><span class="ikon-level-game-stamp">DEFUSE</span></div>';
  if(p1.level4Complete){const done=document.createElement('b');done.textContent='Completed · Level 5 unlocked';l4.appendChild(done);}
  else if(!level3Done){const lock=document.createElement('p');lock.textContent='🔒 Level 3 ke dono parts complete karein aur assigned sabhi practical files upload karein.';l4.appendChild(lock);}
  else loadIkonGameLevel(ch,reg,4,l4);
  card.appendChild(l4);
  const l5=document.createElement('div');l5.className='ikon-level-panel ikon-level-5';l5.style.cssText='padding:14px;margin:10px 0;border-radius:12px;background:#fff1f5';
  l5.classList.add('ikon-level-game-hub','ikon-level-game-final');
  l5.innerHTML='<div class="ikon-level-game-heading"><span class="ikon-level-game-icon">👑</span><div><small>LEVEL 05 · THE FINAL TRIAL</small><h4>ULTIMATE CHAMPION</h4><p>Your final test. Complete every round to finish.</p></div><span class="ikon-level-game-stamp">FINAL</span></div>';
  if(p1.level5Complete){const done=document.createElement('b');done.textContent='Ultimate Champion submitted / reviewed.';l5.appendChild(done);}
  else if(p1.level5Pending){const pending=document.createElement('p');pending.textContent='✓ Definitions submitted · Admin review pending. Admin marks yahan baad mein update honge.';l5.appendChild(pending);}
  else if(!p1.level4Complete){const lock=document.createElement('p');lock.textContent='🔒 Pehle Level 4 Bomb Defuse complete karein.';l5.appendChild(lock);}
  else loadIkonGameLevel(ch,reg,5,l5);
  card.appendChild(l5);
  // Incomplete challenges show only the normal level/question flow.
  // The leaderboard is shown only after Levels 1–5 and all practical uploads are submitted.
  container.appendChild(card);
}
function loadIkonGameLevel(ch,reg,level,box){
  const action=level===3?'assignmentLevel3Shuffle':(level===4?'assignmentLevel4Riddles':'assignmentUltimate');
  const url=SCRIPT_URL+'?action='+action+'&regNo='+encodeURIComponent(reg)+'&paper='+encodeURIComponent(ch.paper)+'&challengeId='+encodeURIComponent(ch.challengeId)+'&_='+Date.now();
  const loading=document.createElement('p');loading.textContent='Loading '+(level===4?'Bomb Defuse':'challenge')+'...';loading.style.cssText='padding:10px;color:#334155;font-weight:600';box.appendChild(loading);
  fetch(url,{cache:'no-store'}).then(async r=>{
    const raw=await r.text();let d;
    try{d=JSON.parse(raw);}catch(err){throw new Error('Apps Script ne JSON response nahi diya. Deployment/version check karein. '+raw.slice(0,180));}
    if(!r.ok)throw new Error('Server HTTP '+r.status+': '+(d.message||'Request failed'));
    if(!d || d.success!==true)throw new Error((d&&d.message)||'Challenge load nahi hua.');
    return d;
  }).then(d=>{
    loading.remove();
    if(d.completed){const done=document.createElement('p');done.textContent=level===3?'✓ Shuffle completed · '+d.score+'/'+d.total+' marks. Practical uploads ke baad Bomb Defuse unlock hoga.':'✓ Bomb Defused · '+d.score+'/'+d.total+' marks. Level 5 unlocked.';done.style.cssText='padding:12px;color:#047857;font-weight:800';box.appendChild(done);return;}
    if(!Array.isArray(d.items)||!d.items.length)throw new Error('Is challenge ke questions nahi mile.');
    if(level===4){if(d.items.length!==5)throw new Error('Bomb Defuse ke liye server se exactly 5 questions milne chahiye. Sheet mein 5 valid questions check karein.');d.items.bombToken=d.bombToken||'';renderIkonBombDefuse(ch,reg,d.items,box);}
    else renderIkonGameForm(ch,reg,level,d.items,box);
  }).catch(e=>{
    loading.textContent='Level '+level+' load error: '+(e&&e.message?e.message:String(e));
    loading.style.cssText='padding:10px;margin-top:8px;border-radius:8px;background:#fff1f2;color:#991b1b;font-weight:700;white-space:normal';
  });
}

function renderIkonBombDefuse(ch,reg,items,box){
  const root=document.createElement('section');
  root.className='ikon-level4-bomb';
  root.style.cssText='margin:14px 0;padding:clamp(14px,2.4vw,24px);border:1px solid #334155;border-radius:24px;background:radial-gradient(ellipse at 50% -20%,#334e75 0%,#17243c 48%,#080f1f 100%);color:#f8fafc;overflow:hidden;box-shadow:0 22px 55px rgba(2,8,23,.38),inset 0 1px 0 rgba(255,255,255,.12);position:relative';
  const style=document.createElement('style');
  style.textContent=`
    .ikbomb-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
    .ikbomb-kicker{font-size:10px;letter-spacing:2.4px;font-weight:1000;color:#fbbf24}
    .ikbomb-title{font-size:clamp(22px,3vw,30px);font-weight:1000;margin:5px 0;color:#fff;text-shadow:0 2px 15px #60a5fa55}
    .ikbomb-timer{font:1000 27px/1 monospace;color:#fecaca;letter-spacing:2px;padding:11px 15px;border-radius:13px;background:#450a0a66;border:1px solid #f8717166;box-shadow:0 0 22px #ef444422}
    .ikbomb-timer.urgent{animation:ikbombPulse .75s infinite alternate;color:#fff;background:#991b1b}
    @keyframes ikbombPulse{to{box-shadow:0 0 25px #ef4444;transform:scale(1.04)}}
    .ikbomb-stage{display:grid;grid-template-columns:minmax(150px, .78fr) minmax(0,2fr);gap:16px;margin:18px 0}
    .ikbomb-device{position:relative;min-height:178px;border:1px solid #64748b88;border-radius:18px;background:linear-gradient(145deg,#26364f,#0b1425);display:flex;align-items:center;justify-content:center;overflow:hidden}
    .ikbomb-device:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(135deg,transparent 0 12px,#ffffff06 12px 13px)}
    .ikbomb-core{width:112px;height:112px;border-radius:28px;background:linear-gradient(145deg,#475569,#111827);border:4px solid #94a3b8;box-shadow:inset 0 0 0 5px #0f172a,0 12px 30px #0009;display:flex;align-items:center;justify-content:center;position:relative;z-index:1}
    .ikbomb-core:before{content:"";position:absolute;inset:12px;border:2px dashed #f87171;border-radius:20px;animation:ikbombSpin 12s linear infinite}
    @keyframes ikbombSpin{to{transform:rotate(360deg)}}
    .ikbomb-core span{font-size:48px;filter:drop-shadow(0 4px 8px #0009)}
    .ikbomb-led{position:absolute;top:12px;left:14px;width:9px;height:9px;border-radius:50%;background:#ef4444;box-shadow:0 0 12px #ef4444;animation:ikbombPulse .7s infinite alternate}
    .ikbomb-console{border:1px solid #64748b88;border-radius:18px;background:linear-gradient(145deg,#1e2d43,#111c30);padding:14px}
    .ikbomb-console-head{display:flex;justify-content:space-between;gap:8px;align-items:center;color:#cbd5e1;font-size:11px;font-weight:900;letter-spacing:1px}
    .ikbomb-steps{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;margin:12px 0}
    .ikbomb-step{height:8px;border-radius:20px;background:#475569;box-shadow:inset 0 1px 2px #0008}
    .ikbomb-step.done{background:linear-gradient(90deg,#16a34a,#86efac);box-shadow:0 0 12px #22c55e88}
    .ikbomb-step.current{background:linear-gradient(90deg,#f59e0b,#fde68a);box-shadow:0 0 12px #f59e0b88}
    .ikbomb-statrow{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
    .ikbomb-stat{font-size:11px;font-weight:900;color:#cbd5e1;padding:7px 10px;border:1px solid #64748b66;border-radius:99px;background:#0f172a88}
    .ikbomb-question{padding:clamp(14px,2vw,20px);border:1px solid #64748b99;border-radius:18px;background:linear-gradient(145deg,#25364d,#172337);box-shadow:inset 0 1px 0 #ffffff12}
    .ikbomb-qmeta{font-size:10px;letter-spacing:1.7px;color:#fbbf24;font-weight:1000;margin-bottom:9px}
    .ikbomb-qtext{font-size:clamp(16px,2vw,20px);line-height:1.45;font-weight:900;color:#fff;margin-bottom:16px;white-space:pre-wrap}
    .ikbomb-wires{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}
    .ikbomb-wire{position:relative;display:flex;align-items:center;gap:11px;width:100%;min-height:58px;padding:11px 14px;border:1px solid #ffffff38;border-radius:13px;color:#fff!important;font-size:13px;font-weight:900;text-align:left;cursor:pointer;overflow:hidden;transition:transform .16s,filter .16s,box-shadow .16s;box-shadow:0 7px 15px #0004}
    .ikbomb-wire:before{content:"";width:13px;height:13px;flex:0 0 13px;border-radius:50%;background:currentColor;box-shadow:0 0 0 3px #ffffff24,0 0 12px currentColor}
    .ikbomb-wire:after{content:"";position:absolute;left:0;top:0;bottom:0;width:5px;background:#ffffff66}
    .ikbomb-wire:hover{transform:translateY(-2px);filter:brightness(1.14);box-shadow:0 10px 22px #0006}
    .ikbomb-wire:disabled{cursor:default;opacity:.72}
    .ikbomb-wire.wire-red{background:linear-gradient(110deg,#7f1d1d,#dc2626)!important}
    .ikbomb-wire.wire-blue{background:linear-gradient(110deg,#1e40af,#2563eb)!important}
    .ikbomb-wire.wire-yellow{background:linear-gradient(110deg,#854d0e,#eab308)!important;color:#fff!important}
    .ikbomb-wire.wire-green{background:linear-gradient(110deg,#166534,#16a34a)!important}
    .ikbomb-wire.wire-cut{animation:ikbombCut .72s cubic-bezier(.2,.8,.2,1) forwards;filter:brightness(1.55)}
    @keyframes ikbombCut{0%{transform:translateX(0) rotate(0);clip-path:inset(0)}18%{transform:translateX(-6px) rotate(-2deg)}36%{transform:translateX(7px) rotate(2deg)}55%{transform:translateX(-4px)}100%{transform:translateX(120%) rotate(8deg);opacity:0;clip-path:inset(0 0 0 100%)}}
    .ikbomb-feedback{min-height:30px;margin-top:14px;text-align:center;font-size:15px;font-weight:1000;color:#fbbf24;text-shadow:0 2px 12px #0008}
    .ikbomb-timerbar{height:7px;background:#475569;border-radius:20px;overflow:hidden;margin-top:12px}
    .ikbomb-timerbar span{display:block;height:100%;width:100%;background:linear-gradient(90deg,#22c55e,#a3e635);transition:width .8s linear}
    @media(max-width:650px){.ikbomb-stage{grid-template-columns:1fr}.ikbomb-device{min-height:115px}.ikbomb-core{width:82px;height:82px;border-radius:22px}.ikbomb-core span{font-size:36px}.ikbomb-wires{grid-template-columns:1fr}.ikbomb-wire{min-height:52px}}
  `;
  root.appendChild(style);
  const head=document.createElement('div');head.className='ikbomb-head';
  const heading=document.createElement('div');heading.innerHTML='<div class="ikbomb-kicker">IKON SECURITY SYSTEM · LEVEL 04</div><div class="ikbomb-title">💣 BOMB DEFUSE PROTOCOL</div><div style="font-size:12px;color:#a9bad1;font-weight:700">Choose the correct wire. Save the system before countdown ends.</div>';
  const timer=document.createElement('div');timer.className='ikbomb-timer';timer.textContent='03:00';head.append(heading,timer);root.appendChild(head);
  const stage=document.createElement('div');stage.className='ikbomb-stage';
  const device=document.createElement('div');device.className='ikbomb-device';device.innerHTML='<span class="ikbomb-led"></span><div class="ikbomb-core"><span>💣</span></div>';
  const consoleBox=document.createElement('div');consoleBox.className='ikbomb-console';
  consoleBox.innerHTML='<div class="ikbomb-console-head"><span>DEFUSAL SEQUENCE</span><span class="ikbomb-counter">00 / 05 WIRES CUT</span></div><div class="ikbomb-steps"><i class="ikbomb-step current"></i><i class="ikbomb-step"></i><i class="ikbomb-step"></i><i class="ikbomb-step"></i><i class="ikbomb-step"></i></div><div style="font-size:12px;color:#cbd5e1;line-height:1.6">Five correct connections are required to disarm the device.</div><div class="ikbomb-statrow"><span class="ikbomb-stat">⚡ 5 TARGET WIRES</span><span class="ikbomb-stat">↻ WRONG = RETRY</span><span class="ikbomb-stat">⏱ 180 SECONDS</span></div>';
  stage.append(device,consoleBox);root.appendChild(stage);
  const timerbar=document.createElement('div');timerbar.className='ikbomb-timerbar';const timerfill=document.createElement('span');timerbar.appendChild(timerfill);root.appendChild(timerbar);
  const qbox=document.createElement('div');qbox.className='ikbomb-question';
  const qcount=document.createElement('div');qcount.className='ikbomb-qmeta';
  const question=document.createElement('div');question.className='ikbomb-qtext';
  const wires=document.createElement('div');wires.className='ikbomb-wires';
  qbox.append(qcount,question,wires);root.appendChild(qbox);
  const result=document.createElement('div');result.className='ikbomb-feedback';root.appendChild(result);
  box.appendChild(root);

  const palette=['wire-red','wire-blue','wire-yellow','wire-green'];
  const labels=['RED WIRE','BLUE WIRE','YELLOW WIRE','GREEN WIRE'];
  let index=0,seconds=180,finished=false,tick=null,submitting=false;
  const answers={};
  const steps=Array.from(consoleBox.querySelectorAll('.ikbomb-step'));
  const counter=consoleBox.querySelector('.ikbomb-counter');
  function stopTimer(){if(tick){clearInterval(tick);tick=null;}}
  function finish(passed,timeExpired){
    if(finished||submitting)return;
    finished=true;stopTimer();submitting=true;
    Array.from(wires.querySelectorAll('button')).forEach(b=>b.disabled=true);
    result.style.color=passed?'#86efac':'#fca5a5';
    result.textContent=passed?'🎉 SYSTEM SECURED · BOMB DEFUSED!':'💥 CRITICAL FAILURE · BOMB BLAST';
    ikonAssignmentPost({action:'submitLevel4Riddles',regNo:reg,paper:ch.paper,challengeId:ch.challengeId,
      bombToken:items.bombToken,answers:answers,timeExpired:!!timeExpired})
      .then(d=>{
        result.textContent=d.message||result.textContent;
        result.style.color=d.completed?'#86efac':'#fca5a5';
        if(d.completed && typeof window.loadAssignmentsForStudent==='function') window.loadAssignmentsForStudent();
      }).catch(err=>{
        result.textContent='Save error: '+(err.message||'Please contact IKON Admin.');
        result.style.color='#fca5a5';
      });
  }
  function renderQuestion(){
    if(finished)return;
    const it=items[index];
    qcount.textContent='TARGET WIRE '+(index+1)+' / 5';
    question.textContent=it.question;
    counter.textContent=String(index).padStart(2,'0')+' / 05 WIRES CUT';
    steps.forEach((el,i)=>{el.classList.toggle('done',i<index);el.classList.toggle('current',i===index);});
    wires.innerHTML='';
    const colors=palette.slice();
    for(let i=colors.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[colors[i],colors[j]]=[colors[j],colors[i]];}
    it.options.forEach((value,optIndex)=>{
      const btn=document.createElement('button');btn.type='button';
      btn.className='ikbomb-wire '+colors[optIndex];
      btn.innerHTML='<span style="font-size:10px;letter-spacing:1px;opacity:.8">'+labels[optIndex]+'</span><span style="font-size:13px;line-height:1.35">'+String(value).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))+'</span>';
      btn.addEventListener('click',()=>{
        if(finished||submitting)return;
        const choice=['A','B','C','D'][optIndex];
        btn.disabled=true;
        ikonAssignmentPost({action:'checkBombWire',regNo:reg,paper:ch.paper,challengeId:ch.challengeId,
          bombToken:items.bombToken,itemId:it.itemId,choice:choice})
          .then(d=>{
            if(d.correct){
              answers[it.itemId]=choice;
              btn.classList.add('wire-cut');
              result.style.color='#86efac';result.textContent='⚡ CORRECT CONNECTION · WIRE CUT!';
              setTimeout(()=>{
                index++;
                if(index>=5){steps.forEach(el=>el.classList.add('done'));counter.textContent='05 / 05 WIRES CUT';timerfill.style.width='100%';finish(true,false);}
                else renderQuestion();
              },720);
            }else{
              btn.disabled=false;
              result.style.color='#fbbf24';result.textContent='✖ WRONG WIRE · SYSTEM LOCKED? NO! RETRY!';
            }
          }).catch(err=>{
            btn.disabled=false;result.textContent=err.message||'Connection error';result.style.color='#fca5a5';
          });
      });
      wires.appendChild(btn);
    });
  }
  function updateTimer(){
    const m=Math.floor(seconds/60),s=seconds%60;
    timer.textContent=String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
    timer.classList.toggle('urgent',seconds<=30);
    timerfill.style.width=(seconds/180*100)+'%';
    if(seconds<=0){finish(false,true);return;}
    seconds--;
  }
  renderQuestion();updateTimer();tick=setInterval(updateTimer,1000);
}

function renderIkonGameForm(ch,reg,level,items,box){
  if(!items.length){const p=document.createElement('p');p.textContent='Is level ke questions abhi available nahi hain.';box.appendChild(p);return;}
  const isFinal=level===5;
  const root=document.createElement('div');
  root.className=isFinal?'ikon-playable-game ikon-playable-final':'ikon-playable-game ikon-playable-battle';
  if(!document.getElementById('ikon-level-game-readable-text')){
    const readable=document.createElement('style');readable.id='ikon-level-game-readable-text';
    readable.textContent=`
      .ikon-playable-game .ikon-playable-question h6{font-size:clamp(17px,2vw,21px)!important;line-height:1.5!important;font-weight:800!important}
      .ikon-playable-game .ikon-playable-option{font-size:16px!important;line-height:1.5!important;min-height:54px!important}
      .ikon-playable-game .ikon-playable-option-text{font-size:16px!important;line-height:1.5!important;white-space:normal!important}
      .ikon-playable-game .ikon-sequence-card,.ikon-playable-game .ikon-error-detective{font-size:15px}
      .ikon-playable-game .ikon-sequence-card strong,.ikon-playable-game .ikon-error-detective strong{font-size:14px!important}
      .ikon-playable-game .ikon-sequence-card button,.ikon-playable-game .ikon-error-detective button{font-size:14px!important;line-height:1.45!important;min-height:44px}
      .ikon-playable-game .ikon-sequence-card div[style*='font-size:12px'],.ikon-playable-game .ikon-error-detective div[style*='font-size:12px']{font-size:15px!important;line-height:1.55!important}
      .ikon-playable-game .ikon-playable-stage-head h6{font-size:17px!important;line-height:1.4!important}
      .ikon-playable-game .ikon-playable-stage-head p,.ikon-playable-game .ikon-playable-stage-head small{font-size:13px!important;line-height:1.5!important}
      .ikon-playable-game .ikon-memory-shuffle-value{font-size:15px!important;line-height:1.5!important}
      .ikon-playable-game .ikon-memory-shuffle-guide,.ikon-playable-game .ikon-memory-shuffle-hint{font-size:14px!important}
      .ikon-final-action-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:12px}
      .ikon-final-action-card{min-width:0;padding:13px;border:1px solid #5875aa;border-radius:12px;background:#1d2d4d;color:#f8fafc;display:flex;flex-direction:column;gap:10px}
      .ikon-final-action-card .action-copy{font-size:16px;line-height:1.55;overflow-wrap:anywhere;min-height:56px}
      .ikon-final-action-card button{border:1px solid #7191ca;border-radius:8px;padding:11px;background:#31558f;color:white;font-size:13px;font-weight:900;cursor:pointer}
      .ikon-final-action-card button:disabled{opacity:.55;cursor:default}
      .ikon-final-action-card .deploy{background:#126c78;border-color:#5eead4}
      .ikon-final-hint{font-size:14px;line-height:1.6;color:#dbeafe;margin:10px 0}
      .ikon-final-scoreboard{margin-top:18px;padding:clamp(14px,3vw,24px);border:1px solid #5875aa;border-radius:16px;background:linear-gradient(145deg,#142544,#202f50);color:#f8fafc}
      .ikon-final-scoreboard h3{font-size:22px;margin:0 0 5px}
      .ikon-final-scoreboard .score-sub{font-size:13px;color:#c7d8ff;margin:0 0 16px}
      .ikon-final-score-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:14px 0}
      .ikon-final-score-tile{padding:13px 10px;border-radius:11px;background:#263b61;border:1px solid #526d9d;text-align:center}
      .ikon-final-score-tile small{display:block;font-size:11px;color:#c7d8ff;font-weight:800}
      .ikon-final-score-tile strong{display:block;font-size:23px;margin-top:5px}
      .ikon-final-score-table{width:100%;border-collapse:collapse;margin-top:12px;font-size:14px}
      .ikon-final-score-table th,.ikon-final-score-table td{padding:11px 9px;border-bottom:1px solid rgba(191,219,254,.18);text-align:left}
      .ikon-final-score-table th{font-size:11px;letter-spacing:.5px;color:#c7d8ff}
      .ikon-final-score-table tr.is-me{background:rgba(20,184,166,.18);font-weight:800}
      .ikon-final-score-note{font-size:12px;line-height:1.5;color:#c7d8ff;margin-top:12px}
      .ikon-final-back{margin-top:16px;width:100%;padding:13px;border:0;border-radius:10px;background:#1d6ed1;color:#fff;font-weight:900;font-size:14px;cursor:pointer}
      @media(max-width:560px){.ikon-final-action-grid{grid-template-columns:1fr}.ikon-final-score-tiles{grid-template-columns:repeat(3,minmax(0,1fr))}.ikon-final-score-tile strong{font-size:19px}.ikon-final-score-table{font-size:12px}.ikon-final-score-table th,.ikon-final-score-table td{padding:9px 6px}}
    `;
    document.head.appendChild(readable);
  }
  const answers={};
  const typeOf=x=>String(x.gameType||'MCQ').trim().toUpperCase();
  const group=(types)=>items.filter(x=>types.includes(typeOf(x)));
  const stages=isFinal?[
    {id:'define',title:'DEFINE THE FEATURE',sub:'Har feature ki definition apne words mein likhein. Admin manually marks verify karega.',icon:'✍️',types:['DEFINE_FEATURE']}
  ]:level===3?[
    {id:'memory',title:'FLIP & SHUFFLE',sub:'7 seconds cards dekhein, 3 shuffle rounds follow karein aur sahi option select karein.',icon:'🧠',types:['MATCH_PAIRS']}
  ]:[
    {id:'memory',title:'FLIP & SHUFFLE',sub:'7 seconds cards dekhein, 3 shuffle rounds follow karein aur sahi option select karein.',icon:'🧠',types:['MATCH_PAIRS']},
    {id:'spot',title:'ERROR FIND',sub:'Diye gaye statements mein galat statement identify karein.',icon:'🕵️',types:['SPOT_ERROR']}
  ];
  const activeStages=stages.map(s=>({...s,items:group(s.types)})).filter(s=>s.items.length);
  const top=document.createElement('div');top.className='ikon-playable-hero';
  const icon=document.createElement('div');icon.className='ikon-playable-hero-icon';icon.textContent=isFinal?'👑':'⚔️';
  const intro=document.createElement('div');
  const eyebrow=document.createElement('small');eyebrow.textContent=isFinal?'THE FINAL CHAMPIONSHIP':'FIVE-ROUND BRAIN ARENA';
  const title=document.createElement('h5');title.textContent=isFinal?'ULTIMATE CHAMPION':'BRAIN BATTLE ARENA';
  const desc=document.createElement('p');desc.textContent=isFinal?'Har question ka answer apne words mein type karein. Submission ke baad admin manually marks verify karega.':'Complete Flip & Shuffle aur Error Find.';
  intro.append(eyebrow,title,desc);top.append(icon,intro);root.appendChild(top);

  const status=document.createElement('div');status.className='ikon-playable-status';
  const statusLabel=document.createElement('span');statusLabel.textContent='MISSION PROGRESS';
  const statusCount=document.createElement('strong');statusCount.textContent='0 / '+items.length+' answered';
  const meter=document.createElement('div');meter.className='ikon-playable-meter';
  const meterFill=document.createElement('i');meter.appendChild(meterFill);
  status.append(statusLabel,statusCount,meter);root.appendChild(status);

  function updateProgress(){
    const n=items.filter(x=>Object.prototype.hasOwnProperty.call(answers,x.itemId)).length;
    statusCount.textContent=n+' / '+items.length+' answered';
    meterFill.style.width=(n/items.length*100)+'%';
  }
  function setAnswer(item,value,card,selectedButton){
    answers[item.itemId]=String(value);
    if(card)card.querySelectorAll('.ikon-playable-option').forEach(b=>{b.classList.remove('is-picked');b.setAttribute('aria-pressed','false');});
    if(selectedButton){selectedButton.classList.add('is-picked');selectedButton.setAttribute('aria-pressed','true');}
    updateProgress();
  }
  // LEVEL 4 ONLY: Memory Shuffle Challenge.
  // Existing sheet data, marks, other rounds, Level 5 and server API stay unchanged.
  function makeIkonMemoryShuffleOptions(item,card){
    if(!document.getElementById('ikon-memory-shuffle-styles')){
      const style=document.createElement('style');
      style.id='ikon-memory-shuffle-styles';
      style.textContent=`
        .ikon-memory-shuffle-game{margin-top:12px;display:flex;flex-direction:column;gap:12px}
        .ikon-memory-shuffle-guide{font-size:12px;line-height:1.6;color:#c9d7f6;margin:0}
        .ikon-memory-shuffle-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;border-radius:10px;background:#182749;border:1px solid #415682}
        .ikon-memory-shuffle-phase{font-size:11px;letter-spacing:.7px;font-weight:800;color:#f1f5ff}
        .ikon-memory-shuffle-count{flex-shrink:0;font-size:13px;font-weight:900;color:#facc15;font-variant-numeric:tabular-nums}
        .ikon-memory-shuffle-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;position:relative;isolation:isolate}
        .ikon-memory-shuffle-game .ikon-shuffle-tile{box-sizing:border-box;position:relative;display:flex;align-items:center;justify-content:center;gap:8px;min-width:0;min-height:70px;width:100%;padding:12px 10px;border:1px solid #7591d1;border-radius:10px;background:#435eab;color:#fff;cursor:default;font-size:13px;font-weight:700;text-align:center;overflow-wrap:anywhere;touch-action:manipulation;transform:none}
        .ikon-memory-shuffle-game .ikon-shuffle-tile.is-visible{background:#36435f;border-color:#8da4da;color:#f8fafc}
        .ikon-memory-shuffle-game .ikon-shuffle-tile.is-pickable{cursor:pointer;border-color:#b5c7fa;box-shadow:0 0 0 1px rgba(147,197,253,.3)}
        .ikon-memory-shuffle-game .ikon-shuffle-tile.is-picked{background:#155e75;border-color:#67e8f9;box-shadow:0 0 0 2px rgba(103,232,249,.28)}
        .ikon-memory-shuffle-game .ikon-shuffle-tile:disabled{opacity:1}
        .ikon-memory-shuffle-game .ikon-shuffle-tile:focus-visible{outline:3px solid #fde68a;outline-offset:3px}
        .ikon-memory-shuffle-letter{display:inline-flex;align-items:center;justify-content:center;flex:0 0 23px;height:23px;border-radius:6px;background:rgba(255,255,255,.18);font-size:12px}
        .ikon-memory-shuffle-value{display:inline-block;min-width:0;line-height:1.4}
        .ikon-memory-shuffle-back{font-size:28px;line-height:1.2;font-weight:900;color:#fff}
        .ikon-memory-shuffle-start{border:0;border-radius:10px;padding:12px 16px;background:#1d6ed1;color:#fff;font-weight:900;cursor:pointer;width:100%;letter-spacing:.2px}
        .ikon-memory-shuffle-start:hover{background:#257feb}
        .ikon-memory-shuffle-start:focus-visible{outline:3px solid #fde68a;outline-offset:3px}
        .ikon-memory-shuffle-hint{margin:0;min-height:20px;color:#dbeafe;font-size:12px;line-height:1.5}
        @media(max-width:520px){.ikon-memory-shuffle-grid{gap:8px}.ikon-memory-shuffle-game .ikon-shuffle-tile{padding:10px 7px;min-height:78px;font-size:11px}.ikon-memory-shuffle-guide{font-size:11px}}
      `;
      document.head.appendChild(style);
    }

    const shell=document.createElement('div');shell.className='ikon-memory-shuffle-game';
    const guide=document.createElement('p');guide.className='ikon-memory-shuffle-guide';
    guide.textContent='Pehle 7 seconds options yaad karein. Cards hide hone ke baad 3 baar position change hogi. Phir memory se sahi card choose karein.';
    const bar=document.createElement('div');bar.className='ikon-memory-shuffle-bar';
    const phaseText=document.createElement('strong');phaseText.className='ikon-memory-shuffle-phase';phaseText.textContent='READY TO MEMORIZE';
    const countText=document.createElement('span');countText.className='ikon-memory-shuffle-count';countText.textContent='15 SEC';
    bar.append(phaseText,countText);
    const grid=document.createElement('div');grid.className='ikon-memory-shuffle-grid';
    const startBtn=document.createElement('button');startBtn.type='button';startBtn.className='ikon-memory-shuffle-start';
    startBtn.textContent='START MEMORY CHALLENGE';
    const hint=document.createElement('p');hint.className='ikon-memory-shuffle-hint';
    hint.textContent='Ready hone par START dabayein. 7-second observation uske baad shuru hoga.';
    shell.append(guide,bar,grid,startBtn,hint);

    const entries=(item.options||[]).filter(v=>String(v||'').trim()!=='')
      .map((value,index)=>({value:String(value),letter:String.fromCharCode(65+index)}));
    if(entries.length!==4){
      startBtn.disabled=true;startBtn.textContent='FOUR OPTIONS REQUIRED';
      hint.textContent='Google Sheet mein is MATCH_PAIRS question ke exactly 4 options hone chahiye.';
      return shell;
    }

    let phase='ready';
    let locked=false;
    const tiles=[];
    const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));

    entries.forEach(entry=>{
      const tile=document.createElement('button');
      tile.type='button';tile.className='ikon-playable-option ikon-shuffle-tile';
      tile.disabled=true;tile.setAttribute('aria-pressed','false');
      function faceUp(){
        tile.replaceChildren();
        const letter=document.createElement('span');letter.className='ikon-memory-shuffle-letter';letter.textContent=entry.letter;
        const value=document.createElement('span');value.className='ikon-memory-shuffle-value';value.textContent=entry.value;
        tile.append(letter,value);tile.classList.add('is-visible');
        tile.setAttribute('aria-label',entry.letter+': '+entry.value);
      }
      function faceDown(){
        const back=document.createElement('span');back.className='ikon-memory-shuffle-back';back.textContent='?';
        tile.replaceChildren(back);tile.classList.remove('is-visible');
        tile.setAttribute('aria-label','Hidden memory card');
      }
      faceDown();
      tile.addEventListener('click',()=>{
        if(phase!=='choose'||locked)return;
        // One pick only: seeing the revealed answer cannot be used to try another card.
        locked=true;phase='done';
        faceUp();
        setAnswer(item,entry.value,card,tile);
        tiles.forEach(t=>{t.button.disabled=true;t.button.classList.remove('is-pickable');});
        phaseText.textContent='ANSWER LOCKED';countText.textContent='✓ SELECTED';
        hint.textContent='Selected answer: '+entry.value+'. Final score Brain Battle submit karne par check hoga.';
      });
      grid.appendChild(tile);
      tiles.push({button:tile,faceUp,faceDown});
    });

    // Swap only ONE adjacent pair at a time. The other two cards stay still.
    // This makes the movement easy to follow and prevents the whole grid
    // from moving together or visually blending into one another.
    let lastSwapKey='';
    async function swapTwoCards(firstIndex,secondIndex){
      const order=Array.from(grid.children);
      const first=order[firstIndex];
      const second=order[secondIndex];
      if(!first || !second || first===second)return;

      const beforeFirst=first.getBoundingClientRect();
      const beforeSecond=second.getBoundingClientRect();

      // Exchange only these two DOM positions; all other cards retain theirs.
      const next=order.slice();
      next[firstIndex]=second;
      next[secondIndex]=first;
      grid.replaceChildren(...next);

      const afterFirst=first.getBoundingClientRect();
      const afterSecond=second.getBoundingClientRect();
      const firstDx=beforeFirst.left-afterFirst.left;
      const firstDy=beforeFirst.top-afterFirst.top;
      const secondDx=beforeSecond.left-afterSecond.left;
      const secondDy=beforeSecond.top-afterSecond.top;

      // Set the inverse positions without transition, then animate just
      // the two cards involved in this swap.
      [first,second].forEach(button=>{
        button.style.setProperty('transition','none','important');
      });
      first.style.setProperty('transform',`translate(${firstDx}px,${firstDy}px)`,'important');
      second.style.setProperty('transform',`translate(${secondDx}px,${secondDy}px)`,'important');
      void grid.offsetHeight;

      [first,second].forEach(button=>{
        button.style.setProperty('transition','transform 780ms cubic-bezier(.22,.72,.22,1)','important');
        button.style.setProperty('transform','translate(0px,0px)','important');
      });

      await wait(820);
      [first,second].forEach(button=>{
        button.style.removeProperty('transition');
        button.style.removeProperty('transform');
      });
      await wait(180);
    }

    function chooseAdjacentSwap(){
      // Adjacent grid neighbours only: horizontal and vertical swaps.
      // No diagonal crossing, and no full-grid movement.
      const pairs=[[0,1],[2,3],[0,2],[1,3]];
      let available=pairs.filter(pair=>pair.join('-')!==lastSwapKey);
      if(!available.length)available=pairs;
      const selected=available[Math.floor(Math.random()*available.length)];
      lastSwapKey=selected.join('-');
      return selected;
    }

    async function shuffleCardsOnce(turn){
      // Each visible shuffle round contains two separate, sequential
      // neighbour swaps. Only the selected pair moves during each swap.
      for(let move=1;move<=2;move++){
        if(!shell.isConnected)return;
        countText.textContent='SHUFFLE '+turn+' / 3 · MOVE '+move+' / 2';
        const pair=chooseAdjacentSwap();
        await swapTwoCards(pair[0],pair[1]);
      }
    }

    startBtn.addEventListener('click',async()=>{
      if(phase!=='ready')return;
      phase='observe';startBtn.hidden=true;
      tiles.forEach(t=>t.faceUp());
      phaseText.textContent='OBSERVE & REMEMBER';
      hint.textContent='Options ki positions yaad karein. Cards 7 seconds baad hide ho jayenge.';
      const deadline=Date.now()+15000;
      function updateCountdown(){countText.textContent=Math.max(0,Math.ceil((deadline-Date.now())/1000))+'s';}
      updateCountdown();
      const ticker=setInterval(updateCountdown,100);
      await wait(15000);
      clearInterval(ticker);
      if(!shell.isConnected)return;
      phase='shuffle';
      tiles.forEach(t=>t.faceDown());
      phaseText.textContent='FOLLOW THE CARD MOVEMENT';
      hint.textContent='Dhyan se dekhein: cards ki positions 3 baar change hongi.';
      for(let turn=1;turn<=3;turn++){
        if(!shell.isConnected)return;
        countText.textContent='SHUFFLE '+turn+' / 3';
        await shuffleCardsOnce(turn);
        await wait(300);
      }
      if(!shell.isConnected)return;
      phase='choose';
      phaseText.textContent='NOW PICK FROM MEMORY';countText.textContent='YOUR TURN';
      hint.textContent='Correct option jis card mein tha, us card par click karein. Sirf ek selection allowed hai.';
      tiles.forEach(t=>{t.button.disabled=false;t.button.classList.add('is-pickable');});
    });
    return shell;
  }

  function makeOptions(item,card,mode){
    const grid=document.createElement('div');grid.className='ikon-playable-options';
    (item.options||[]).filter(v=>String(v||'').trim()!=='').forEach((opt,i)=>{
      const b=document.createElement('button');b.type='button';b.className='ikon-playable-option';b.setAttribute('aria-pressed','false');
      const letter=document.createElement('span');letter.className='ikon-playable-option-letter';letter.textContent=String.fromCharCode(65+i);
      const value=document.createElement('span');value.className='ikon-playable-option-text';value.textContent=String(opt);
      const check=document.createElement('span');check.className='ikon-playable-option-check';check.textContent='✓';
      b.append(letter,value,check);
      b.addEventListener('click',()=>setAnswer(item,opt,card,b));
      grid.appendChild(b);
    });
    return grid;
  }

  function makeDefinitionInput(item,card){
    const wrap=document.createElement('div');wrap.className='ikon-definition-answer';
    wrap.style.cssText='display:flex;flex-direction:column;gap:8px;margin-top:12px';
    const label=document.createElement('label');label.textContent='YOUR DEFINITION';label.style.cssText='font-weight:900;font-size:12px;color:#c7d8ff;letter-spacing:.5px';
    const area=document.createElement('textarea');area.rows=4;area.maxLength=2500;area.placeholder='Apne words mein definition aur example likhein...';
    area.style.cssText='width:100%;box-sizing:border-box;resize:vertical;min-height:110px;padding:12px;border:1px solid #6b83b5;border-radius:10px;background:#fff;color:#17233b;font:15px/1.5 Arial,sans-serif';
    area.addEventListener('input',()=>{answers[item.itemId]=area.value;updateProgress();});
    wrap.append(label,area);return wrap;
  }

  // LEVEL 4 STAGE 2: Workflow investigation. Student inspects the four
  // candidate workflows, then selects the one that correctly completes the task.
  function makeSequenceBuilder(item,card){
    const wrap=document.createElement('div');
    wrap.className='ikon-sequence-builder';
    wrap.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px';
    const hint=document.createElement('p');
    hint.className='ikon-memory-hint';
    hint.textContent='Har workflow ko INSPECT karein. Steps ka order samjhein, phir sahi workflow select karein.';
    card.appendChild(hint);
    const values=(item.options||[]).filter(v=>String(v||'').trim()!=='').map(String);
    const inspected=new Set();
    const selectButtons=[];
    values.forEach((value,index)=>{
      const panel=document.createElement('div');
      panel.className='ikon-sequence-card';
      panel.style.cssText='min-width:0;padding:11px;border:1px solid #526b9e;border-radius:11px;background:#202f50;color:#f8fafc;display:flex;flex-direction:column;gap:9px';
      const head=document.createElement('div');head.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px';
      const name=document.createElement('strong');name.textContent='WORKFLOW '+String.fromCharCode(65+index);name.style.cssText='font-size:11px;letter-spacing:.5px;color:#c7d8ff';
      const state=document.createElement('span');state.textContent='NOT INSPECTED';state.style.cssText='font-size:9px;font-weight:800;color:#fbbf24';
      head.append(name,state);
      const preview=document.createElement('div');preview.textContent='Sequence hidden — inspect to view the process.';preview.style.cssText='font-size:12px;line-height:1.55;color:#dbeafe;min-height:52px;display:flex;align-items:center';
      const inspect=document.createElement('button');inspect.type='button';inspect.textContent='INSPECT WORKFLOW';inspect.style.cssText='border:1px solid #6d8bc5;border-radius:8px;padding:9px;background:#304d82;color:#fff;font-size:10px;font-weight:900;cursor:pointer';
      const choose=document.createElement('button');choose.type='button';choose.className='ikon-playable-option';choose.textContent='SELECT THIS WORKFLOW';choose.disabled=true;choose.setAttribute('aria-pressed','false');choose.style.cssText='border:0;border-radius:8px;padding:10px;background:#1768bd;color:#fff;font-size:10px;font-weight:900;cursor:pointer;opacity:.45';
      selectButtons.push(choose);
      inspect.addEventListener('click',()=>{
        preview.textContent=value.split(/\s*>\s*/).map((step,i)=>`${i+1}. ${step.trim()}`).join('   →   ');
        preview.style.alignItems='flex-start';
        state.textContent='INSPECTED';state.style.color='#86efac';
        inspect.textContent='WORKFLOW INSPECTED';inspect.disabled=true;inspect.style.opacity='.65';
        inspected.add(index);
        const allInspected=inspected.size===values.length;
        selectButtons.forEach(btn=>{btn.disabled=!allInspected;btn.style.opacity=allInspected?'1':'.45';});
        hint.textContent=allInspected?'All workflows inspected. Ab compare karke correct workflow select karein.':`${inspected.size}/${values.length} workflows inspected. Baaki workflows bhi inspect karein.`;
      });
      choose.addEventListener('click',()=>{
        if(inspected.size!==values.length)return;
        setAnswer(item,value,card,choose);
        wrap.querySelectorAll('.ikon-playable-option').forEach(btn=>{btn.disabled=false;btn.style.opacity='1';});
        choose.textContent='✓ WORKFLOW SELECTED';
        hint.textContent='Workflow selected. Agar zaroorat ho to doosra workflow select karke apna decision badal sakte hain.';
      });
      panel.append(head,preview,inspect,choose);wrap.appendChild(panel);
    });
    return wrap;
  }

  // LEVEL 4 STAGE 3: Evidence investigation. Each statement is covered
  // until inspected; all four must be inspected before the student reports
  // the statement containing the error. The submitted answer remains the
  // original option text so the existing Apps Script scoring contract stays intact.
  function makeErrorDetective(item,card){
    const wrap=document.createElement('div');wrap.className='ikon-error-detective';
    wrap.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px';
    const hint=document.createElement('p');hint.className='ikon-memory-hint';
    hint.textContent='Evidence cards ko ek-ek karke inspect karein. Sabhi statements dekhne ke baad galat statement report karein.';
    card.appendChild(hint);
    const values=(item.options||[]).filter(v=>String(v||'').trim()!=='').map(String);
    const inspected=new Set();
    const buttons=[];
    values.forEach((value,index)=>{
      const panel=document.createElement('div');panel.style.cssText='min-width:0;padding:11px;border:1px solid #526b9e;border-radius:11px;background:#202f50;color:#f8fafc;display:flex;flex-direction:column;gap:9px';
      const head=document.createElement('div');head.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px';
      const name=document.createElement('strong');name.textContent='EVIDENCE '+String.fromCharCode(65+index);name.style.cssText='font-size:11px;letter-spacing:.5px;color:#c7d8ff';
      const state=document.createElement('span');state.textContent='SEALED';state.style.cssText='font-size:9px;font-weight:800;color:#fbbf24';head.append(name,state);
      const statement=document.createElement('div');statement.textContent='Statement hidden. Inspect this evidence.';statement.style.cssText='min-height:62px;display:flex;align-items:center;font-size:12px;line-height:1.5;color:#dbeafe;overflow-wrap:anywhere';
      const inspect=document.createElement('button');inspect.type='button';inspect.textContent='INSPECT EVIDENCE';inspect.style.cssText='border:1px solid #6d8bc5;border-radius:8px;padding:9px;background:#304d82;color:#fff;font-size:10px;font-weight:900;cursor:pointer';
      const report=document.createElement('button');report.type='button';report.className='ikon-playable-option';report.textContent='REPORT THIS ERROR';report.disabled=true;report.setAttribute('aria-pressed','false');report.style.cssText='border:0;border-radius:8px;padding:10px;background:#9a3412;color:#fff;font-size:10px;font-weight:900;cursor:pointer;opacity:.45';
      inspect.addEventListener('click',()=>{
        statement.textContent=value;state.textContent='INSPECTED';state.style.color='#86efac';
        inspect.textContent='EVIDENCE OPENED';inspect.disabled=true;inspect.style.opacity='.65';
        inspected.add(index);
        report.disabled=inspected.size!==values.length;report.style.opacity=report.disabled?'.45':'1';
        hint.textContent=inspected.size===values.length?'All evidence inspected. Ab jis statement mein error hai, us par REPORT THIS ERROR dabayein.':`${inspected.size}/${values.length} evidence inspected. Baaki cards bhi inspect karein.`;
      });
      report.addEventListener('click',()=>{
        if(inspected.size!==values.length)return;
        setAnswer(item,value,card,report);
        wrap.querySelectorAll('.ikon-playable-option').forEach(btn=>{btn.disabled=false;btn.style.opacity='1';});
        report.textContent='✓ ERROR REPORTED';
        hint.textContent='Your report is selected. You can inspect your choice and change it before submitting Brain Battle.';
      });
      panel.append(head,statement,inspect,report);wrap.appendChild(panel);buttons.push(report);
    });
    return wrap;
  }

  // LEVEL 4: Weekly Riddle answers are written responses checked by Apps Script
  // against ACCEPTED ANSWERS / KEYWORDS in the Assignment Level 4 Riddles sheet.
  function makeWeeklyRiddleInput(item,card){
    const wrap=document.createElement('div');
    wrap.className='ikon-weekly-riddle-answer';
    wrap.style.cssText='display:flex;flex-direction:column;gap:8px;margin-top:12px';
    const label=document.createElement('label');
    label.textContent='YOUR RIDDLE ANSWER';
    label.style.cssText='font-weight:900;font-size:12px;color:#c7d8ff;letter-spacing:.5px';
    const area=document.createElement('textarea');
    area.rows=3;area.maxLength=1500;
    area.placeholder='Yahan apna answer type karein...';
    area.style.cssText='width:100%;box-sizing:border-box;resize:vertical;min-height:88px;padding:12px;border:1px solid #6b83b5;border-radius:10px;background:#fff;color:#17233b;font:15px/1.5 Arial,sans-serif';
    area.setAttribute('aria-label','Weekly riddle answer');
    area.addEventListener('input',()=>{
      const value=area.value.trim();
      if(value){answers[item.itemId]=value;card.classList.remove('needs-answer');}
      else{delete answers[item.itemId];}
      updateProgress();
    });
    wrap.append(label,area);
    return wrap;
  }

  // LEVEL 5: Mission Briefing uses action-plan cards instead of the usual MCQ list.
  function makeFinalScenario(item,card){
    const wrap=document.createElement('div');wrap.className='ikon-final-action-grid';
    const hint=document.createElement('p');hint.className='ikon-final-hint';
    hint.textContent='Situation ko dhyan se padhein. Har action plan compare karein aur mission ke liye sabse suitable response deploy karein.';
    card.appendChild(hint);
    (item.options||[]).filter(v=>String(v||'').trim()!=='').forEach((value,index)=>{
      const panel=document.createElement('div');panel.className='ikon-final-action-card';
      const label=document.createElement('strong');label.textContent='ACTION PLAN '+String.fromCharCode(65+index);label.style.cssText='font-size:12px;letter-spacing:.6px;color:#c7d8ff';
      const copy=document.createElement('div');copy.className='action-copy';copy.textContent=value;
      const choose=document.createElement('button');choose.type='button';choose.className='ikon-playable-option';choose.textContent='SELECT ACTION PLAN';choose.setAttribute('aria-pressed','false');
      choose.addEventListener('click',()=>{
        setAnswer(item,value,card,choose);
        wrap.querySelectorAll('button').forEach(b=>{b.textContent=b===choose?'✓ PLAN SELECTED':'SELECT ACTION PLAN';b.style.opacity=b===choose?'1':'.72';});
        hint.textContent='Action plan selected. You can change your decision before submitting the championship.';
      });
      panel.append(label,copy,choose);wrap.appendChild(panel);
    });
    return wrap;
  }

  // LEVEL 5: Command Console hides each action until the student inspects it.
  // After all command files are inspected, the student deploys one final choice.
  function makeFinalCommandConsole(item,card){
    const wrap=document.createElement('div');wrap.className='ikon-final-action-grid';
    const hint=document.createElement('p');hint.className='ikon-final-hint';
    hint.textContent='Command files ko inspect karke compare karein. Sabhi files dekhne ke baad correct command deploy karein.';
    card.appendChild(hint);
    const values=(item.options||[]).filter(v=>String(v||'').trim()!=='').map(String);
    const inspected=new Set();
    const deployButtons=[];
    values.forEach((value,index)=>{
      const panel=document.createElement('div');panel.className='ikon-final-action-card';
      const label=document.createElement('strong');label.textContent='SEALED COMMAND '+String.fromCharCode(65+index);label.style.cssText='font-size:12px;letter-spacing:.6px;color:#c7d8ff';
      const copy=document.createElement('div');copy.className='action-copy';copy.textContent='Command details hidden. Inspect this file.';
      const inspect=document.createElement('button');inspect.type='button';inspect.textContent='INSPECT COMMAND';
      const deploy=document.createElement('button');deploy.type='button';deploy.className='deploy ikon-playable-option';deploy.textContent='DEPLOY THIS COMMAND';deploy.disabled=true;deploy.setAttribute('aria-pressed','false');
      deployButtons.push(deploy);
      inspect.addEventListener('click',()=>{
        copy.textContent=value;label.textContent='COMMAND '+String.fromCharCode(65+index)+' · INSPECTED';
        inspect.disabled=true;inspect.textContent='FILE INSPECTED';inspected.add(index);
        const ready=inspected.size===values.length;
        deployButtons.forEach(b=>{b.disabled=!ready;});
        hint.textContent=ready?'All commands inspected. Ab best command deploy karein.':`${inspected.size}/${values.length} command files inspected.`;
      });
      deploy.addEventListener('click',()=>{
        if(inspected.size!==values.length)return;
        setAnswer(item,value,card,deploy);
        deployButtons.forEach(b=>{b.disabled=false;b.textContent=b===deploy?'✓ COMMAND DEPLOYED':'DEPLOY THIS COMMAND';b.style.opacity=b===deploy?'1':'.7';});
        hint.textContent='Command deployed. Aap submit karne se pehle apna decision change kar sakte hain.';
      });
      panel.append(label,copy,inspect,deploy);wrap.appendChild(panel);
    });
    return wrap;
  }

  function renderUltimateScoreboard(result){
    const data=result&&result.leaderboard?result.leaderboard:{};
    const list=Array.isArray(data.rows)?data.rows:[];
    const me=data.me||{};
    root.replaceChildren();
    const panel=document.createElement('section');panel.className='ikon-final-scoreboard';
    const title=document.createElement('h3');title.textContent='🏆 ULTIMATE CHAMPION · FINAL SCOREBOARD';
    const sub=document.createElement('p');sub.className='score-sub';sub.textContent='Paper: '+(ch.paper||'')+' · Challenge: '+(ch.challengeId||'');
    panel.append(title,sub);
    const tiles=document.createElement('div');tiles.className='ikon-final-score-tiles';
    [["YOUR RANK",me.rank!=null?'#'+me.rank:'—'],["YOUR SCORE",(result.score||0)+' / '+(result.total||0)],["ACCURACY",(result.percentage||0)+'%']].forEach(pair=>{
      const tile=document.createElement('div');tile.className='ikon-final-score-tile';
      const label=document.createElement('small');label.textContent=pair[0];const value=document.createElement('strong');value.textContent=String(pair[1]);tile.append(label,value);tiles.appendChild(tile);
    });
    panel.appendChild(tiles);
    const table=document.createElement('table');table.className='ikon-final-score-table';
    const thead=document.createElement('thead'),hr=document.createElement('tr');
    ['RANK','STUDENT','MARKS','RESULT'].forEach(t=>{const th=document.createElement('th');th.textContent=t;hr.appendChild(th);});thead.appendChild(hr);table.appendChild(thead);
    const tbody=document.createElement('tbody');
    const topRows=list.slice(0,10);
    const shown=topRows.slice();
    if(me && me.rank && !shown.some(x=>x.isCurrent))shown.push({...me,isCurrent:true});
    shown.sort((a,b)=>Number(a.rank||999999)-Number(b.rank||999999));
    shown.forEach(row=>{
      const tr=document.createElement('tr');
      if(row.isCurrent)tr.className='is-me';
      [row.rank!=null?'#'+row.rank:'—',row.name||'Student',(Number(row.score)||0)+' / '+(Number(row.total)||0),(Number(row.percentage)||0)+'%'].forEach(value=>{const td=document.createElement('td');td.textContent=String(value);tr.appendChild(td);});
      tbody.appendChild(tr);
    });
    if(!shown.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=4;td.textContent='No other completed students are available for this paper yet.';tr.appendChild(td);tbody.appendChild(tr);}
    table.appendChild(tbody);panel.appendChild(table);
    const note=document.createElement('p');note.className='ikon-final-score-note';note.textContent='Leaderboard mein isi paper aur isi challenge ke completed Level 5 attempts shamil hain. Aapki row highlight ki gayi hai.';panel.appendChild(note);
    const back=document.createElement('button');back.type='button';back.className='ikon-final-back';back.textContent='BACK TO ASSIGNMENTS';back.addEventListener('click',()=>window.loadAssignmentsForStudent());panel.appendChild(back);
    root.appendChild(panel);
  }

  activeStages.forEach((stage,stageIndex)=>{
    const section=document.createElement('section');section.className='ikon-playable-stage stage-'+stage.id;
    const head=document.createElement('div');head.className='ikon-playable-stage-head';
    const badge=document.createElement('span');badge.className='ikon-playable-stage-icon';badge.textContent=stage.icon;
    const copy=document.createElement('div');
    const label=document.createElement('small');label.textContent='STAGE '+String(stageIndex+1).padStart(2,'0')+' · '+stage.items.length+' CHALLENGE'+(stage.items.length===1?'':'S');
    const h=document.createElement('h6');h.textContent=stage.title;
    const p=document.createElement('p');p.textContent=stage.sub;
    copy.append(label,h,p);head.append(badge,copy);section.appendChild(head);

    stage.items.forEach((item,index)=>{
      const mode=typeOf(item)==='MATCH_PAIRS'?'memory':typeOf(item)==='WEEKLY_RIDDLE'?'riddle':typeOf(item)==='SPEED_ROUND'?'speed':typeOf(item)==='ARRANGE_STEPS'?'steps':typeOf(item)==='SPOT_ERROR'?'spot':typeOf(item)==='SCENARIO'?'scenario':'mcq';
      const card=document.createElement('article');card.className='ikon-playable-question';
      const meta=document.createElement('div');meta.className='ikon-playable-question-meta';
      const num=document.createElement('span');num.textContent='CHALLENGE '+String(index+1).padStart(2,'0');
      const pts=document.createElement('b');pts.textContent='+'+(Number(item.marks)||1)+' POINTS';
      meta.append(num,pts);
      const q=document.createElement('h6');q.textContent=item.question||'Challenge';
      card.append(meta,q);
      let options;
      if(isFinal && typeOf(item)==='DEFINE_FEATURE'){
        options=makeDefinitionInput(item,card);
      }else if(mode==='riddle' && level===4){
        options=makeWeeklyRiddleInput(item,card);
      }else if(mode==='memory'){
        options=makeIkonMemoryShuffleOptions(item,card);
      }else if(mode==='steps' && level===4){
        options=makeSequenceBuilder(item,card);
      }else if(mode==='spot' && (level===4 || level===5)){
        options=makeErrorDetective(item,card);
      }else if(isFinal && mode==='scenario'){
        options=makeFinalScenario(item,card);
      }else if(isFinal && mode==='mcq'){
        options=makeFinalCommandConsole(item,card);
      }else{
        options=makeOptions(item,card,'choice');
      }
      card.appendChild(options);
      if(mode==='speed'){
        const tag=document.createElement('div');tag.className='ikon-speed-tag';tag.textContent='⚡ RAPID FIRE';card.insertBefore(tag,meta);
      }
      section.appendChild(card);
    });

    if(stage.id==='speed'){
      const clock=document.createElement('div');clock.className='ikon-speed-clock is-idle';
      const clockLabel=document.createElement('span');clockLabel.textContent='STATUS: READY · RAPID FIRE';
      const clockValue=document.createElement('strong');clockValue.textContent='45s';
      const startClock=document.createElement('button');startClock.type='button';startClock.className='ikon-speed-start';startClock.textContent='START RAPID FIRE';
      clock.append(clockLabel,clockValue,startClock);section.insertBefore(clock,section.children[1]);
      let remaining=45, timer=null, speedStarted=false;
      startClock.addEventListener('click',()=>{
        if(speedStarted)return;
        speedStarted=true;clock.classList.remove('is-idle');clock.classList.add('is-running');
        clockLabel.textContent='STATUS: RAPID FIRE ACTIVE';startClock.disabled=true;startClock.textContent='RAPID FIRE LIVE';
        timer=setInterval(()=>{
          remaining--;clockValue.textContent=remaining+'s';
          if(remaining<=10)clock.classList.add('is-urgent');
          if(remaining<=0){clearInterval(timer);clock.classList.remove('is-running');clock.classList.add('is-finished');clockLabel.textContent='STATUS: TIME UP';clockValue.textContent='TIME!';}
        },1000);
      });
    }
    root.appendChild(section);
  });

  const submit=document.createElement('button');submit.type='button';submit.className='ikon-playable-submit';
  submit.innerHTML=isFinal?'✍️ SUBMIT FOR ADMIN REVIEW':(level===3?'🧠 SUBMIT SHUFFLE':'⚔️ SUBMIT BRAIN BATTLE');
  submit.addEventListener('click',()=>{
    const missingItem=items.find(x=>{
      const value=answers[x.itemId];
      return !Object.prototype.hasOwnProperty.call(answers,x.itemId) || String(value==null?'':value).trim()==='';
    });
    if(missingItem){
      const card=Array.from(root.querySelectorAll('.ikon-playable-question')).find(el=>{
        const heading=el.querySelector('h6');
        const question=String(heading&&heading.textContent||'');
        return question===String(missingItem.question||'Challenge');
      });
      if(card){card.classList.add('needs-answer');card.scrollIntoView({behavior:'smooth',block:'center'});}
      alert('Har challenge ka answer select ya type karein. Missing: '+(missingItem.question||missingItem.itemId));return;
    }
    submit.disabled=true;submit.textContent=isFinal?'SUBMITTING FOR ADMIN REVIEW...':'VERIFYING YOUR RESULT...';
    ikonAssignmentPost({action:level===3?'submitLevel3Shuffle':(level===4?'submitBrainBattle':'submitUltimateChampion'),regNo:reg,paper:ch.paper,challengeId:ch.challengeId,answers:answers})
      .then(d=>{
        if(level===5){
          // Level 5 submission is the student's final action: show the live
          // leaderboard immediately, without requiring a manual page refresh.
          const missionCard=box.closest('.ikon-mission-card')||box;
          root.remove();
          renderIkonCompletedChallengeLeaderboard(ch,reg,missionCard);
          return;
        }
        alert((level===3?'Shuffle':'Brain Battle')+' complete! Score: '+d.score+'/'+d.total+'. '+(d.message||''));window.loadAssignmentsForStudent();
      })
      .catch(e=>{alert(e.message);submit.disabled=false;submit.textContent=isFinal?'SUBMIT FOR ADMIN REVIEW':(level===3?'🧠 SUBMIT SHUFFLE':'⚔️ SUBMIT BRAIN BATTLE');});
  });
  root.appendChild(submit);box.appendChild(root);
}

function renderIkonLevel3QuickFix(ch,reg,box){
  const panel=document.createElement('section');panel.className='ikon-level3-finderror-panel';
  panel.style.cssText='margin:12px 0;padding:16px;border:1px solid #d9e4f2;border-radius:14px;background:#fff';
  const head=document.createElement('div');head.innerHTML='<span style="font-size:12px;font-weight:900;letter-spacing:1px;color:#2563eb">LEVEL 3 · PART 1</span><h4 style="font-size:22px;margin:5px 0 7px">🕵️ FIND ERROR MCQ</h4><p style="font-size:15px;line-height:1.6;margin:0;color:#475569">Question padhein aur A/B/C/D mein se ek sahi option click karein.</p>';panel.appendChild(head);
  const state=document.createElement('p');state.textContent='Loading Find Error questions...';state.style.cssText='font-weight:700;color:#475569';panel.appendChild(state);box.appendChild(panel);
  const url=SCRIPT_URL+'?action=assignmentLevel3FindError&regNo='+encodeURIComponent(reg)+'&paper='+encodeURIComponent(ch.paper)+'&challengeId='+encodeURIComponent(ch.challengeId)+'&_='+Date.now();
  fetch(url,{cache:'no-store'}).then(r=>r.json()).then(d=>{
    if(!d.success)throw new Error(d.message||'Find Error load failed');
    if(d.completed){state.textContent='✓ Find Error completed · '+d.score+'/'+d.total;state.style.color='#047857';return;}
    const items=d.items||[];if(!items.length)throw new Error('Is challenge ke Find Error MCQs nahi mile.');
    state.textContent=items.length+' questions · Har question ka ek option select karein.';
    const answers={},cards=[];const form=document.createElement('div');form.className='ikon-finderror-form';
    items.forEach((it,i)=>{
      const card=document.createElement('div');card.style.cssText='display:block;margin:12px 0;padding:13px;border:1px solid #e2e8f0;border-radius:11px;background:#f8fafc';
      const q=document.createElement('div');q.textContent=(i+1)+'. '+it.question;q.style.cssText='font-size:17px;line-height:1.55;font-weight:800;color:#172554;margin-bottom:10px;white-space:pre-wrap';card.appendChild(q);
      const opts=document.createElement('div');opts.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px';const buttons=[];
      ['A','B','C','D'].forEach((letter,j)=>{const b=document.createElement('button');b.type='button';b.textContent=letter+'. '+it.options[j];b.style.cssText='width:100%;box-sizing:border-box;padding:12px;text-align:left;border:1px solid #cbd5e1;border-radius:9px;background:#fff;color:#1e293b;font-size:15px;font-weight:700;min-height:48px;cursor:pointer;white-space:normal';b.setAttribute('aria-pressed','false');b.onclick=()=>{answers[it.itemId]=letter;buttons.forEach(x=>{x.style.background='#fff';x.style.borderColor='#cbd5e1';x.style.color='#1e293b';x.setAttribute('aria-pressed','false');});b.style.background='#dbeafe';b.style.borderColor='#2563eb';b.style.color='#1d4ed8';b.setAttribute('aria-pressed','true');};buttons.push(b);opts.appendChild(b);});
      card.appendChild(opts);form.appendChild(card);cards.push(card);
    });
    const submit=document.createElement('button');submit.type='button';submit.textContent='SUBMIT FIND ERROR';submit.className='primary';submit.style.cssText='font-size:15px;padding:13px 20px;min-height:48px';
    const result=document.createElement('p');result.style.cssText='font-size:14px;font-weight:700';
    submit.onclick=()=>{if(Object.keys(answers).length!==items.length){result.textContent='Har question ke liye A/B/C/D mein se ek option select karein.';result.style.color='#b91c1c';return;}submit.disabled=true;submit.textContent='CHECKING...';ikonAssignmentPost({action:'submitLevel3FindError',regNo:reg,paper:ch.paper,challengeId:ch.challengeId,answers}).then(x=>{result.textContent='✓ Find Error complete · '+x.score+'/'+x.total+' marks. Ab practical tasks upload karein.';result.style.color='#047857';submit.textContent='COMPLETED';state.textContent='Find Error submitted';}).catch(e=>{result.textContent=e.message;result.style.color='#b91c1c';submit.disabled=false;submit.textContent='SUBMIT FIND ERROR';});};
    panel.append(form,submit,result);
  }).catch(e=>{state.textContent='Find Error error: '+e.message;state.style.color='#b91c1c';});
}

function renderIkonLevel3Shuffle(ch,reg,box){
  const panel=document.createElement('section');panel.className='ikon-level3-shuffle-panel';
  panel.style.cssText='margin:12px 0;padding:16px;border:1px solid #c7d2fe;border-radius:14px;background:#f8faff';
  const head=document.createElement('div');head.innerHTML='<span style="font-size:12px;font-weight:900;letter-spacing:1px;color:#4f46e5">LEVEL 3 · PART 2</span><h4 style="font-size:22px;margin:5px 0 7px">🧠 FLIP & SHUFFLE</h4><p style="font-size:15px;line-height:1.6;margin:0;color:#475569">7 seconds options yaad karein, phir cards 3 rounds shuffle honge. Sahi card select karein.</p>';
  panel.appendChild(head);box.appendChild(panel);
  loadIkonGameLevel(ch,reg,3,panel);
}

function renderIkonLevel3Matching(ch,reg,box){
  const panel=document.createElement('section');panel.className='ikon-level3-match-panel';
  const head=document.createElement('div');head.className='ikon-level3-match-head';
  head.innerHTML='<span class="ikon-level3-match-kicker">LEVEL 3 · PART 2</span><h4>CONNECT THE MATCHES</h4><p>Left side ke option ko right side ke correct question se mouse se line kheench kar jodiye.</p>';
  panel.appendChild(head);
  const state=document.createElement('div');state.className='ikon-match-state';state.textContent='Loading matching activity...';panel.appendChild(state);box.appendChild(panel);
  const url=SCRIPT_URL+'?action=level3Matching&regNo='+encodeURIComponent(reg)+'&paper='+encodeURIComponent(ch.paper)+'&challengeId='+encodeURIComponent(ch.challengeId)+'&_='+Date.now();
  fetch(url,{cache:'no-store'}).then(r=>r.json()).then(d=>{
    if(!d.success)throw new Error(d.message||'Matching load failed');
    if(d.completed){state.className='ikon-match-state is-done';state.textContent='✓ Part 2 completed — all four connections were submitted.';return;}
    const items=d.items||[];
    if(items.length!==4)throw new Error('Sheet mein exactly 4 matching pairs hone chahiye.');
    const shuffled=items.slice().sort(()=>Math.random()-.5);
    const board=document.createElement('div');board.className='ikon-match-board';
    const left=document.createElement('div');left.className='ikon-match-column';
    const right=document.createElement('div');right.className='ikon-match-column';
    const leftTitle=document.createElement('h5');leftTitle.textContent='OPTIONS';const rightTitle=document.createElement('h5');rightTitle.textContent='QUESTIONS';
    left.appendChild(leftTitle);right.appendChild(rightTitle);
    const leftNodes=[],rightNodes=[],connections={};let active=null;
    items.forEach((it,i)=>{const n=document.createElement('button');n.type='button';n.className='ikon-match-node';n.textContent=it.left;n.dataset.id=it.matchId;n.addEventListener('click',()=>selectLeft(n));left.appendChild(n);leftNodes.push(n);});
    shuffled.forEach((it,i)=>{const n=document.createElement('button');n.type='button';n.className='ikon-match-node';n.textContent=it.right;n.dataset.id=it.rightId;n.addEventListener('click',()=>selectRight(n));right.appendChild(n);rightNodes.push(n);});
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('ikon-match-lines');board.append(left,svg,right);panel.appendChild(board);
    const controls=document.createElement('div');controls.className='ikon-match-controls';
    const reset=document.createElement('button');reset.type='button';reset.textContent='RESET LINES';reset.className='ikon-match-reset';
    const submit=document.createElement('button');submit.type='button';submit.textContent='SUBMIT MATCHING';submit.className='ikon-match-submit';
    const result=document.createElement('p');result.className='ikon-match-result';controls.append(reset,submit);panel.append(controls,result);
    function selectLeft(n){active=n;leftNodes.forEach(x=>x.classList.toggle('is-active',x===n));result.textContent='Now select the matching question on the right.';}
    function selectRight(n){if(!active){result.textContent='Pehle left side ka option select karein.';return;}const key=active.dataset.id;Object.keys(connections).forEach(k=>{if(connections[k]===n.dataset.id)delete connections[k];});connections[key]=n.dataset.id;active.classList.add('is-connected');n.classList.add('is-connected');active.classList.remove('is-active');active=null;paintLines();result.textContent=Object.keys(connections).length+'/4 connections made.';}
    function paintLines(){svg.replaceChildren();const br=board.getBoundingClientRect();Object.keys(connections).forEach(k=>{const a=leftNodes.find(x=>x.dataset.id===k),b=rightNodes.find(x=>x.dataset.id===connections[k]);if(!a||!b)return;const ar=a.getBoundingClientRect(),rr=b.getBoundingClientRect();const line=document.createElementNS('http://www.w3.org/2000/svg','path');line.setAttribute('d',`M ${ar.right-br.left} ${ar.top+ar.height/2-br.top} C ${ar.right-br.left+35} ${ar.top+ar.height/2-br.top}, ${rr.left-br.left-35} ${rr.top+rr.height/2-br.top}, ${rr.left-br.left} ${rr.top+rr.height/2-br.top}`);line.setAttribute('class','ikon-match-line');svg.appendChild(line);});}
    reset.onclick=()=>{Object.keys(connections).forEach(k=>delete connections[k]);leftNodes.concat(rightNodes).forEach(n=>n.classList.remove('is-connected','is-active'));active=null;paintLines();result.textContent='All connections cleared.';};
    submit.onclick=()=>{if(Object.keys(connections).length!==4){result.textContent='Please connect all four pairs first.';return;}submit.disabled=true;submit.textContent='CHECKING...';ikonAssignmentPost({action:'submitLevel3Matching',regNo:reg,paper:ch.paper,challengeId:ch.challengeId,matches:connections}).then(d=>{state.className='ikon-match-state is-done';state.textContent='✓ Matching completed · '+d.correct+'/4 correct';result.textContent='Part 2 successfully submitted.';submit.textContent='COMPLETED';}).catch(e=>{result.textContent=e.message;submit.disabled=false;submit.textContent='SUBMIT MATCHING';});};
    window.addEventListener('resize',paintLines);setTimeout(paintLines,80);
  }).catch(e=>{state.className='ikon-match-state is-error';state.textContent='Matching activity error: '+e.message;});
}
function renderIkonMcqForm(ch,reg,box){
  const form=document.createElement('form');form.className='ikon-mcq-form';form.onsubmit=e=>e.preventDefault();
  (ch.mcq||[]).forEach((q,i)=>{
    const wrap=document.createElement('div');wrap.className='ikon-mcq-question';wrap.style.cssText='padding:10px 0;border-bottom:1px solid #e5eaf2';
    const qtitle=document.createElement('p');qtitle.textContent=(i+1)+'. '+q.question+(q.topic?' ('+q.topic+')':'');wrap.appendChild(qtitle);
    ['A','B','C','D'].forEach((letter,j)=>{const label=document.createElement('label');label.style.cssText='display:block;margin:6px 0;cursor:pointer';const radio=document.createElement('input');radio.type='radio';radio.name='q_'+q.questionNo;radio.value=letter;radio.required=true;label.append(radio,document.createTextNode(' '+letter+'. '+(q.options||[])[j]));wrap.appendChild(label);});form.appendChild(wrap);
  });
  const btn=document.createElement('button');btn.type='button';btn.className='primary';btn.textContent='Submit Level 1';btn.onclick=()=>{
    const answers={};(ch.mcq||[]).forEach(q=>{const x=form.querySelector('input[name="q_'+CSS.escape(String(q.questionNo))+'"]:checked');if(x)answers[q.questionNo]=x.value;});
    if(Object.keys(answers).length!==(ch.mcq||[]).length){alert('Sabhi '+(ch.mcq||[]).length+' questions attempt karein.');return;}
    btn.disabled=true;btn.textContent='Checking...';
    ikonAssignmentPost({action:'submitAssignmentMCQ',regNo:reg,paper:ch.paper,challengeId:ch.challengeId,answers:answers})
      .then(d=>{alert('Level 1 complete! Score: '+d.score+'/'+d.total+'. Level 2 unlocked.');window.loadAssignmentsForStudent();})
      .catch(e=>{alert(e.message);btn.disabled=false;btn.textContent='Submit Level 1';});
  };form.appendChild(btn);box.appendChild(form);
}
function renderIkonPuzzle(ch,reg,box,allPractical,challengeContainer){
  const found=(ch.progress&&ch.progress.level2Words)||[];
  const attempted=(ch.progress&&ch.progress.level2Attempted)||found;
  const next=(ch.puzzle||[]).find(q=>attempted.indexOf(String(q.questionNo))<0);
  if(!next)return;
  const prompt=document.createElement('p');prompt.className='ikon-puzzle-question';prompt.innerHTML='<b>Question '+next.questionNo+':</b> '+String(next.question||'');prompt.style.cssText='font-size:15px;font-weight:650;line-height:1.5;margin:10px 0 12px;color:#17365f';box.appendChild(prompt);
  const feedback=document.createElement('p');feedback.style.minHeight='24px';box.appendChild(feedback);
  const grid=document.createElement('div');grid.className='ikon-puzzle-grid';const gridColumns=(next.grid&&next.grid[0])?String(next.grid[0]).length:15;grid.style.cssText='--ikon-grid-columns:'+gridColumns+';display:grid;grid-template-columns:repeat('+gridColumns+',minmax(0,1fr));gap:4px;width:100%;max-width:760px;margin:14px auto;touch-action:none;user-select:none';box.appendChild(grid);
  const selectionBar=document.createElement('div');selectionBar.className='ikon-puzzle-selection-bar';
  const selectionCaption=document.createElement('span');selectionCaption.textContent='YOUR SELECTION';
  const selectionValue=document.createElement('strong');selectionValue.textContent='Drag across the letters';
  selectionBar.append(selectionCaption,selectionValue);box.appendChild(selectionBar);
  let start=null,dragging=false,selected=[],checking=false;
  const cells=[];
  (next.grid||[]).forEach((row,r)=>String(row).split('').forEach((letter,c)=>{const cell=document.createElement('button');cell.type='button';cell.textContent=letter;cell.dataset.r=r;cell.dataset.c=c;cell.style.cssText='padding:9px 1px;border:1px solid #d5deec;border-radius:8px;background:#fff;font-weight:900;touch-action:none';grid.appendChild(cell);cells.push(cell);}));
  function cellFromPoint(x,y){const el=document.elementFromPoint(x,y);return el&&el.closest?el.closest('button[data-r]'):null;}
  function paint(){
    cells.forEach(c=>{
      const active=selected.some(p=>p.r===Number(c.dataset.r)&&p.c===Number(c.dataset.c));
      c.classList.toggle('is-word-selected',active);c.style.background=active?'#2457d6':'#fff';
      c.style.color=active?'#fff':'#243b5b';c.style.border=active?'2px solid #163eaa':'1px solid #d5deec';
      c.style.boxShadow=active?'0 5px 13px rgba(36,87,214,.35)':'0 1px 2px rgba(20,40,70,.04)';
      c.style.transform=active?'scale(1.07)':'scale(1)';c.style.zIndex=active?'2':'1';
    });
    const word=selected.map(p=>String((next.grid[p.r]||'')[p.c]||'')).join('');
    selectionValue.textContent=word||'Drag across the letters';selectionBar.classList.toggle('has-selection',!!word);
  }
  function makePath(a,b){const dr=b.r-a.r,dc=b.c-a.c;if(dr===0&&dc===0)return [a];if(dr!==0&&dc!==0&&Math.abs(dr)!==Math.abs(dc))return [];const n=Math.max(Math.abs(dr),Math.abs(dc)),sr=Math.sign(dr),sc=Math.sign(dc),out=[];for(let i=0;i<=n;i++)out.push({r:a.r+sr*i,c:a.c+sc*i});return out;}
  function onDown(e){if(checking)return;const cell=e.target.closest('button[data-r]');if(!cell)return;e.preventDefault();start={r:Number(cell.dataset.r),c:Number(cell.dataset.c)};selected=[start];dragging=true;try{grid.setPointerCapture(e.pointerId);}catch(_){}paint();}
  function onMove(e){if(!dragging)return;const cell=cellFromPoint(e.clientX,e.clientY);if(!cell)return;selected=makePath(start,{r:Number(cell.dataset.r),c:Number(cell.dataset.c)});paint();}
  function onUp(){if(!dragging||checking)return;dragging=false;if(!selected.length)return;const word=selected.map(p=>String((next.grid[p.r]||'')[p.c]||'')).join('');
    checking=true;grid.style.pointerEvents='none';feedback.textContent='Checking...';
    const url=SCRIPT_URL+'?action=checkAssignmentPuzzle&regNo='+encodeURIComponent(reg)+'&paper='+encodeURIComponent(ch.paper)+'&challengeId='+encodeURIComponent(ch.challengeId)+'&questionNo='+encodeURIComponent(next.questionNo)+'&selectedWord='+encodeURIComponent(word)+'&_='+Date.now();
    fetch(url,{cache:'no-store'}).then(r=>r.json()).then(d=>{if(!d.success)throw new Error(d.message||'Check failed');
      // Every submitted word consumes the sole attempt, correct or incorrect.
      if(!Array.isArray(ch.progress.level2Attempted))ch.progress.level2Attempted=(ch.progress.level2Words||[]).slice();
      if(ch.progress.level2Attempted.indexOf(String(next.questionNo))<0)ch.progress.level2Attempted.push(String(next.questionNo));
      if(d.correct){
      feedback.textContent='✓ Correct! '+d.foundCount+'/'+d.total+' correct. Attempts: '+(d.attemptedCount||ch.progress.level2Attempted.length)+'/'+d.total+'.';
      selected.forEach(p=>{const c=cells.find(x=>Number(x.dataset.r)===p.r&&Number(x.dataset.c)===p.c);if(c)c.style.background='#bbf7d0';});
      // Correct answers alone count toward marks.
      if(!Array.isArray(ch.progress.level2Words))ch.progress.level2Words=[];
      if(ch.progress.level2Words.indexOf(String(next.questionNo))<0)ch.progress.level2Words.push(String(next.questionNo));
      } else {
        feedback.textContent='✗ Wrong answer. Is question ka attempt use ho gaya; ab next question khulega.';
      }
     if(d.completed||d.level3Unlocked){
  ch.level3Unlocked=true;
  feedback.textContent='✓ Level 2 complete! Level 3 unlocked. Loading Level 3...';

  // Rebuild only this challenge card from the already-loaded practical list.
  // This avoids the extra two network requests and the visible delay caused by
  // reloading the complete assignment portal after the final puzzle word.
  const currentCard=box.closest('.ikon-mission-card');
  if(currentCard && challengeContainer && Array.isArray(allPractical)){
    currentCard.remove();
    renderIkonWeeklyChallenge(ch,allPractical,reg,challengeContainer);
  }else if(typeof window.loadAssignmentsForStudent==='function'){
    window.loadAssignmentsForStudent();
  }
  return;
}
      const card=box.closest('.ikon-mission-card');
      if(card){const fresh=document.createElement('div');fresh.style.cssText='padding:14px;margin:10px 0;border-radius:12px;background:#f7fbf8';fresh.innerHTML='<h4>LEVEL 2 – Question-Based Word Detective</h4><p>Question padhein aur grid mein answer ko mouse/touch se select karein.</p>';
        renderIkonPuzzle(ch,reg,fresh,allPractical,challengeContainer);const old=Array.from(card.children).find(el=>el.querySelector&&el.querySelector('h4')&&el.querySelector('h4').textContent.indexOf('LEVEL 2')===0);if(old)old.replaceWith(fresh);
      }
    }
    ).catch(e=>{feedback.textContent=e.message;}).finally(()=>{checking=false;grid.style.pointerEvents='';});
  }
  grid.addEventListener('pointerdown',onDown);grid.addEventListener('pointermove',onMove);grid.addEventListener('pointerup',onUp);grid.addEventListener('pointercancel',onUp);
  const hint=document.createElement('small');hint.textContent='Letters ko 8 directions mein seedhi line par drag karein: left-right, up-down aur diagonally.';box.appendChild(hint);
}
function renderIkonPracticalTask(a,reg,box,index){
  const item=document.createElement('div');
  item.className='ikon-practical-task-card';
  item.style.cssText='padding:12px;margin:10px 0;border:1px solid #eadfc9;border-radius:10px;background:#fff';
  const status=String(a.status||'PENDING').trim().toUpperCase();
  const h=document.createElement('b');
  h.textContent=(a.topic||'Practical Task')+' · '+status;
  item.appendChild(h);

  const task=document.createElement('p');
  task.textContent=a.task||'';
  item.appendChild(task);

  const meta=document.createElement('p');
  meta.textContent='Maximum Marks: '+Number(a.maxMarks||0)+(a.deadline?' · Deadline: '+a.deadline:'');
  item.appendChild(meta);

  if(a.instructions){
    const ins=document.createElement('p');
    ins.textContent=a.instructions;
    item.appendChild(ins);
  }
  if(a.feedback){
    const fb=document.createElement('p');
    fb.textContent='Admin Feedback: '+a.feedback;
    item.appendChild(fb);
  }

  // Pending/correction tasks must show an upload control even when an older
  // assignmentList response omits the optional canUpload property.
  // A task rendered inside the unlocked Level 3 panel is eligible for upload
  // whenever it has not yet been submitted, regardless of a stale/incorrect
  // canUpload=false flag returned by an older Apps Script deployment.
  // Correction-required/rejected tasks may also be resubmitted.
  const uploadAllowed = status === 'PENDING' ||
    status === 'CORRECTION REQUIRED' || status === 'REJECTED' ||
    a.canUpload === true;

  if(uploadAllowed){
    const input=document.createElement('input');
    input.className='ikon-practical-file-input';
    input.type='file';
    input.accept='.pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.pbix';
    // Each card owns its input reference; repeated/blank legacy IDs cannot collide.
    input.id='ikonPracticalFile_'+String(a.id||'task').replace(/[^a-zA-Z0-9_-]/g,'_')+'_'+String(index==null?0:index)+'_'+Math.random().toString(36).slice(2,8);
    input.style.cssText='display:block;width:100%;margin:10px 0;padding:8px;border:1px solid #cbd5e1;border-radius:8px;background:#fff';

    const btn=document.createElement('button');
    btn.type='button';
    btn.className='primary ikon-practical-upload-btn';
    btn.textContent=status==='CORRECTION REQUIRED'?'Resubmit Practical':'Upload Practical';
    btn.style.cssText='display:inline-block;margin:4px 0;padding:10px 16px;cursor:pointer';
    btn.onclick=()=>window.submitIkonAssignment(a.id,reg,btn,input);

    const msg=document.createElement('div');
    msg.className='assignmentUploadMsg';
    msg.style.cssText='margin-top:8px;font-size:13px;color:#334155';
    item.append(input,btn,msg);
  } else {
    const st=document.createElement('p');
    st.textContent=status==='APPROVED'
      ? 'Marks: '+a.obtainedMarks+' / '+a.maxMarks
      : 'Submission: '+status;
    item.appendChild(st);
  }
  box.appendChild(item);
}

window.submitIkonAssignment = function(assignmentId,reg,button,fileInput){
  const input=fileInput || document.getElementById('file_'+assignmentId),file=input&&input.files?input.files[0]:null;
  const card=button?button.parentElement:null,msg=card?card.querySelector('.assignmentUploadMsg'):null;
  if(!file){if(msg)msg.textContent='File select karein.';return;}
  if(file.size>8*1024*1024){if(msg)msg.textContent='File 8 MB se chhoti honi chahiye.';return;}
  if(!/\.(pdf|jpg|jpeg|png|doc|docx|xls|xlsx|ppt|pptx|pbix)$/i.test(file.name)){if(msg)msg.textContent='Allowed file format select karein.';return;}
  if(button)button.disabled=true;if(msg)msg.textContent='Uploading...';
  const reader=new FileReader();
  reader.onload=function(){
    const dataUrl=String(reader.result||'');
    const base64=dataUrl.indexOf(',')>=0?dataUrl.slice(dataUrl.indexOf(',')+1):'';
    if(!base64){if(msg)msg.textContent='File data read nahi ho paya.';if(button)button.disabled=false;return;}
    clearIkonAssignmentAwayTimer();
    ikonAssignmentPost({action:'uploadAssignment',regNo:reg,assignmentId:assignmentId,fileName:file.name,mimeType:file.type||'application/octet-stream',base64:base64})
      .then(d=>{if(msg)msg.textContent=d.message||'Uploaded successfully.';setTimeout(()=>window.loadAssignmentsForStudent(),700);})
      .catch(e=>{if(msg)msg.textContent='Upload failed: '+e.message;if(button)button.disabled=false;});
  };
  reader.onerror=function(){if(msg)msg.textContent='File read error. Dobara file select karein.';if(button)button.disabled=false;};
  reader.readAsDataURL(file);
};

// Expose all handlers used by inline HTML click handlers.
window.openAssignmentPortal = window.openAssignmentPortal;
window.closeAssignmentPortal = window.closeAssignmentPortal;
window.loadAssignmentsForStudent = window.loadAssignmentsForStudent;
window.submitIkonAssignment = window.submitIkonAssignment;


//====================================================
// IKON ASSIGNMENT ADMIN + MARKS SUMMARY + PDF
// Builds its own login and report UI. No dependency on
// missing static HTML IDs in index.html.
//====================================================
(function(){
  var adminToken = '';
  var adminToken = '';
  var ikonPdfSummaryRows = [];
  var ikonPdfLoginBusy = false;

  function el(id){ return document.getElementById(id); }
  function esc(v){
    return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }

  // IMPORTANT: use unique IDs. The old Student Submissions / Marks Review
  // page uses different IDs and must never be mistaken for this PDF report.
  function ensureIkonAssignmentPdfUI(){
    if(!el('ikonPdfAdminLogin')){
      var login = document.createElement('div');
      login.id = 'ikonPdfAdminLogin';
      login.style.cssText = 'display:none;position:fixed;inset:0;z-index:2147483647;background:rgba(8,22,48,.82);align-items:center;justify-content:center;padding:18px;box-sizing:border-box;';
      login.innerHTML = `
        <div style="width:min(420px,100%);background:#fff;border-radius:18px;padding:26px;box-shadow:0 24px 80px #0005;font-family:Arial,sans-serif">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px">
            <h2 style="margin:0;color:#123b75">Assignment PDF Admin</h2>
            <button type="button" id="ikonPdfAdminClose" aria-label="Close" style="border:0;background:#eef2f7;border-radius:9px;padding:8px 12px;cursor:pointer;font-size:18px">×</button>
          </div>
          <p style="color:#64748b;font-size:13px;margin:12px 0 18px">Admin password enter karein.</p>
          <input id="ikonPdfAdminPassword" type="password" autocomplete="current-password" placeholder="Admin Password" style="width:100%;box-sizing:border-box;padding:14px;border:1px solid #cbd5e1;border-radius:10px;font-size:16px">
          <button type="button" id="ikonPdfAdminLoginButton" style="width:100%;margin-top:14px;padding:14px;border:0;border-radius:10px;background:#075bd8;color:#fff;font-weight:800;cursor:pointer">LOGIN & OPEN ASSIGNMENT PDF</button>
          <div id="ikonPdfAdminMessage" role="status" style="min-height:22px;margin-top:12px;color:#b42318;font-size:13px"></div>
        </div>`;
      document.body.appendChild(login);
      el('ikonPdfAdminClose').addEventListener('click', window.closeIkonAssignmentAdminLogin);
      el('ikonPdfAdminLoginButton').addEventListener('click', window.loginIkonAssignmentAdmin);
      el('ikonPdfAdminPassword').addEventListener('keydown', function(e){
        if(e.key === 'Enter') window.loginIkonAssignmentAdmin();
      });
    }

    if(!el('ikonPdfReportOverlay')){
      var panel = document.createElement('div');
      panel.id = 'ikonPdfReportOverlay';
      panel.style.cssText = 'display:none;position:fixed;inset:0;z-index:2147483646;background:#f3f6fb;overflow:auto;padding:clamp(10px,2vw,26px);box-sizing:border-box;font-family:Arial,sans-serif;color:#172b4d;';
      panel.innerHTML = `
        <div style="max-width:1700px;margin:0 auto;background:#fff;border:1px solid #dbe4f0;border-radius:18px;padding:clamp(14px,2vw,26px);box-shadow:0 12px 40px #18345a18">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
            <div>
              <h1 style="margin:0;color:#124b9a;font-size:clamp(22px,3vw,30px)">IKON ASSIGNMENT PDF REPORT</h1>
              <p style="margin:6px 0 0;color:#64748b">Assignment Marks Summary · Date-wise & Paper-wise</p>
            </div>
            <button type="button" id="ikonPdfAdminLogout" style="border:0;border-radius:9px;background:#b42318;color:#fff;padding:11px 16px;font-weight:700;cursor:pointer">Close / Logout</button>
          </div>

          <section style="margin-top:22px">
            <h2 style="margin:0 0 12px">Assignment Marks Summary</h2>
            <p style="margin:0 0 14px;color:#64748b;font-size:13px">Date aur Paper select karein. Usi date aur paper ke sabhi students ke marks automatically dikh jayenge. Registration Number manually enter karne ki zaroorat nahi hai.</p>

            <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:end;margin:12px 0 18px">
              <label style="font-size:13px;font-weight:700">Select Date<br>
                <select id="ikonPdfDateSelect" style="margin-top:5px;min-width:210px;padding:12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff">
                  <option value="">Select Date</option>
                </select>
              </label>
              <label style="font-size:13px;font-weight:700">Select Paper<br>
                <select id="ikonPdfPaperSelect" disabled style="margin-top:5px;min-width:210px;padding:12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff">
                  <option value="">Select Paper</option>
                </select>
              </label>
              <label style="font-size:13px;font-weight:700">Search Student Name<br>
                <input id="ikonPdfNameSearch" type="search" autocomplete="off" placeholder="Type student name..." style="margin-top:5px;min-width:230px;padding:12px;border:1px solid #cbd5e1;border-radius:8px;background:#fff">
              </label>
              <button type="button" id="ikonPdfSummaryReload" style="padding:12px 16px;border:0;border-radius:8px;background:#1d5fbf;color:#fff;font-weight:700;cursor:pointer">Refresh Records</button>
              <button type="button" id="ikonPdfSummaryDownload" disabled style="padding:12px 16px;border:0;border-radius:8px;background:#087443;color:#fff;font-weight:700;cursor:pointer">Preview / Download PDF</button>
            </div>
            <div id="ikonPdfSummaryStatus" role="status" aria-live="polite" style="padding:10px 0;color:#475569">Date aur Paper select karein.</div>
            <div id="ikonPdfSummaryPreview" style="overflow:auto;margin-top:8px"></div>
          </section>
        </div>`;
      document.body.appendChild(panel);

      el('ikonPdfAdminLogout').addEventListener('click', window.logoutIkonAssignmentAdmin);
      el('ikonPdfSummaryReload').addEventListener('click', window.loadIkonAdminMarksSummary);
      el('ikonPdfSummaryDownload').addEventListener('click', window.downloadIkonAdminMarksSummaryPDF);
      el('ikonPdfDateSelect').addEventListener('change', function(){
        populateIkonPdfPapers();
        renderIkonPdfSummary();
      });
      el('ikonPdfPaperSelect').addEventListener('change', renderIkonPdfSummary);
      el('ikonPdfNameSearch').addEventListener('input', renderIkonPdfSummary);
    }
  }

  window.openIkonAssignmentAdminLogin = function(){
    ensureIkonAssignmentPdfUI();
    var modal = el('ikonPdfAdminLogin');
    var pass = el('ikonPdfAdminPassword');
    var msg = el('ikonPdfAdminMessage');
    if(msg) msg.textContent = '';
    if(pass) pass.value = '';
    if(modal) modal.style.display = 'flex';
    setTimeout(function(){ if(pass) pass.focus(); }, 80);
  };

  window.closeIkonAssignmentAdminLogin = function(){
    var modal = el('ikonPdfAdminLogin');
    if(modal) modal.style.display = 'none';
  };

  window.loginIkonAssignmentAdmin = function(){
    ensureIkonAssignmentPdfUI();
    var pass = el('ikonPdfAdminPassword');
    var msg = el('ikonPdfAdminMessage');
    if(!pass || !pass.value.trim()){
      if(msg) msg.textContent = 'Admin password enter karein.';
      return;
    }
    if(ikonPdfLoginBusy) return;
    ikonPdfLoginBusy = true;

    var enteredPassword = pass.value.trim();
    var button = el('ikonPdfAdminLoginButton');
    if(button){ button.disabled = true; button.textContent = 'VERIFYING...'; }
    if(msg){ msg.style.color = '#475569'; msg.textContent = 'Password verify ho raha hai...'; }

    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timeout = setTimeout(function(){ if(controller) controller.abort(); }, 18000);

    fetch(SCRIPT_URL + '?action=verifyAdmin&code=' + encodeURIComponent(enteredPassword) + '&_=' + Date.now(), {
      cache:'no-store',
      signal: controller ? controller.signal : undefined
    })
    .then(function(r){
      if(!r.ok) throw new Error('Apps Script HTTP error ' + r.status);
      return r.json();
    })
    .then(function(d){
      if(d.status !== 'SUCCESS' || !d.token) throw new Error(d.message || 'Admin password verify nahi hua.');
      adminToken = d.token;
      pass.value = '';
      window.closeIkonAssignmentAdminLogin();

      // Always show our dedicated PDF overlay, never the Student Submissions
      // / Marks Review panel.
      var report = el('ikonPdfReportOverlay');
      if(!report) throw new Error('Assignment PDF Report UI create nahi hua. Page refresh karke dobara try karein.');
      report.style.display = 'block';
      document.body.style.overflow = 'hidden';

      window.loadIkonAdminMarksSummary();
    })
    .catch(function(err){
      if(msg){
        msg.style.color = '#b42318';
        msg.textContent = err && err.name === 'AbortError'
          ? 'Server ne 18 seconds mein response nahi diya. Apps Script deployment URL check karein.'
          : (err.message || 'Login failed.');
      }
      var modal = el('ikonPdfAdminLogin');
      if(modal) modal.style.display = 'flex';
    })
    .finally(function(){
      clearTimeout(timeout);
      ikonPdfLoginBusy = false;
      if(button){ button.disabled = false; button.textContent = 'LOGIN & OPEN ASSIGNMENT PDF'; }
    });
  };

function ikonPdfDateKey(value){
    var s = String(value == null ? '' : value).trim();
    if(!s) return '';
    var m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if(m) return m[3] + '-' + ('0'+m[1]).slice(-2) + '-' + ('0'+m[2]).slice(-2);
    m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if(m) return m[1] + '-' + ('0'+m[2]).slice(-2) + '-' + ('0'+m[3]).slice(-2);
    m = s.match(/^(\d{1,2})-(\d{1,2})-(\d{4})/);
    if(m) return m[3] + '-' + ('0'+m[2]).slice(-2) + '-' + ('0'+m[1]).slice(-2);
    return s;
  }

  function ikonPdfDateLabel(value){
    var key = ikonPdfDateKey(value);
    var m = key.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? m[2] + '/' + m[3] + '/' + m[1] : String(value || '');
  }

  function ikonPdfNumber(value){
    var n = Number(String(value == null ? '' : value).replace(/,/g,'').trim());
    return isFinite(n) ? n : 0;
  }

  function getIkonPdfSelectedRows(){
    var date = el('ikonPdfDateSelect') ? el('ikonPdfDateSelect').value : '';
    var paper = el('ikonPdfPaperSelect') ? el('ikonPdfPaperSelect').value : '';
    var nameQuery = el('ikonPdfNameSearch') ? el('ikonPdfNameSearch').value.trim().toLocaleLowerCase() : '';
    if(!date || !paper) return [];
    return ikonPdfSummaryRows.filter(function(x){
      var sameDate = String(x.dateKey || ikonPdfDateKey(x.date) || '').trim() === date;
      var samePaper = paper === '__ALL_PAPERS__' || String(x.paper || '').trim() === paper;
      var studentName = String(x.name || '').toLocaleLowerCase();
      return sameDate && samePaper && (!nameQuery || studentName.indexOf(nameQuery) !== -1);
    });
  }

  function populateIkonPdfPapers(){
    var date = el('ikonPdfDateSelect') ? el('ikonPdfDateSelect').value : '';
    var select = el('ikonPdfPaperSelect');
    if(!select) return;
    var papers = Array.from(new Set(
      ikonPdfSummaryRows
        .filter(function(x){
          return String(x.dateKey || ikonPdfDateKey(x.date) || '').trim() === date;
        })
        .map(function(x){ return String(x.paper || '').trim(); })
        .filter(Boolean)
    )).sort();
    select.innerHTML = '<option value="">Select Paper</option>' +
      (papers.length ? '<option value="__ALL_PAPERS__">All Papers (Combined PDF)</option>' : '') +
      papers.map(function(p){ return '<option value="' + esc(p) + '">' + esc(p) + '</option>'; }).join('');
    select.disabled = !date || !papers.length;
    if(papers.length === 1) select.value = papers[0];
  }

  function ikonPdfDateHeading(rows){
    var selected = el('ikonPdfDateSelect') ? el('ikonPdfDateSelect').value : '';
    if(selected){
      var option = el('ikonPdfDateSelect').selectedOptions &&
                   el('ikonPdfDateSelect').selectedOptions[0];
      return option ? option.textContent : ikonPdfDateLabel(selected);
    }
    return rows.length ? ikonPdfDateLabel(rows[0].date) : '';
  }

  // One column per level, showing obtained marks only.
  // Level 3 is Find Error + Shuffle combined.
  function ikonPdfColumns(){
    return [
      ['Student Name','name'],
      ['Reg No','regNo'],
      ['Course','course'],
      ['Paper','paper'],
      ['L1','l1'],
      ['L2','l2'],
      ['L3','l3Combined'],
      ['L4','l4'],
      ['L5','l5'],
      ['Practical','practical'],
      ['Grand Total','grand'],
      ['Percentage','percentage'],
      ['Result','result']
    ];
  }

  function ikonPdfCell(row, col){
    if(col[1] === 'l3Combined'){
      return ikonPdfNumber(row.l3Find) + ikonPdfNumber(row.l3Shuffle);
    }
    return row[col[1]] == null ? '' : row[col[1]];
  }

  function renderIkonPdfSummary(){
    var preview = el('ikonPdfSummaryPreview');
    var status = el('ikonPdfSummaryStatus');
    var download = el('ikonPdfSummaryDownload');
    var date = el('ikonPdfDateSelect') ? el('ikonPdfDateSelect').value : '';
    var paper = el('ikonPdfPaperSelect') ? el('ikonPdfPaperSelect').value : '';

    if(download) download.disabled = !(date && paper);
    if(!preview) return;
    if(!date){
      preview.innerHTML = '';
      if(status) status.textContent = 'Pehle Assignment Date select karein.';
      return;
    }
    if(!paper){
      preview.innerHTML = '';
      if(status) status.textContent = 'Ab selected date ka Paper select karein.';
      return;
    }

    var rows = getIkonPdfSelectedRows();
    var paperLabel = paper === '__ALL_PAPERS__' ? 'All Papers (Combined)' : paper;
    if(status) status.textContent = rows.length + ' student record(s) found for ' + ikonPdfDateHeading(rows) + ' · ' + paperLabel + '.';
    if(!rows.length){
      preview.innerHTML = '<div style="padding:22px;text-align:center;color:#64748b;border:1px dashed #cbd5e1;border-radius:12px">Is Date, Paper aur Name Search ke liye koi student record nahi mila.</div>';
      return;
    }

    var cols = ikonPdfColumns();
    var table = '<table style="width:100%;min-width:1100px;border-collapse:collapse;font-size:12px">' +
      '<thead><tr>' + cols.map(function(c){
        return '<th style="position:sticky;top:0;background:#eaf1ff;border:1px solid #cbd5e1;padding:9px;text-align:center">' + c[0] + '</th>';
      }).join('') + '</tr></thead><tbody>' +
      rows.map(function(row){
        return '<tr>' + cols.map(function(c){
          return '<td style="border:1px solid #dbe3ef;padding:8px;text-align:center;white-space:nowrap">' + esc(ikonPdfCell(row,c)) + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody></table>';

    preview.innerHTML =
      '<div style="text-align:center;padding:18px 8px 20px">' +
        '<div style="font-size:26px;font-weight:900;color:#123b75">IKON INSTITUTE</div>' +
        '<div style="font-size:18px;font-weight:800;margin-top:7px">ASSIGNMENT RESULT SUMMARY</div>' +
        '<div style="font-size:25px;font-weight:900;margin-top:12px;color:#102b50">' + esc(ikonPdfDateHeading(rows)) + '</div>' +
        '<div style="font-size:14px;font-weight:700;margin-top:8px;color:#334155">Paper: ' + esc(paperLabel) + '</div>' +
        '<div style="font-size:12px;margin-top:5px;color:#64748b">Student records: ' + rows.length + '</div>' +
      '</div>' + table;
  }

  window.loadIkonAdminMarksSummary = function(){
    ensureIkonAssignmentPdfUI();
    var status = el('ikonPdfSummaryStatus');
    var preview = el('ikonPdfSummaryPreview');
    if(status) status.textContent = 'Assignment Marks Summary se records load ho rahe hain...';
    if(preview) preview.innerHTML = '';

    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timeout = setTimeout(function(){ if(controller) controller.abort(); }, 18000);

    fetch(SCRIPT_URL + '?action=assignmentAdminMarksSummary&token=' + encodeURIComponent(adminToken) + '&_=' + Date.now(), {
      cache:'no-store',
      signal: controller ? controller.signal : undefined
    })
    .then(function(r){
      if(!r.ok) throw new Error('Summary API HTTP error ' + r.status);
      return r.json();
    })
    .then(function(d){
      if(!d.success) throw new Error(d.message || 'Assignment Marks Summary load nahi hua.');
      ikonPdfSummaryRows = Array.isArray(d.rows) ? d.rows : [];

      var dateSelect = el('ikonPdfDateSelect');
      if(dateSelect){
        // Group every student's timestamp by calendar date (not exact timestamp).
        var dateMap = {};
        ikonPdfSummaryRows.forEach(function(x){
          var key = String(x.dateKey || ikonPdfDateKey(x.date) || '').trim();
          if(key && !dateMap[key]) dateMap[key] = String(x.dateLabel || ikonPdfDateLabel(x.date) || key);
        });
        var dates = Object.keys(dateMap).sort();
        dateSelect.innerHTML = '<option value="">Select Date</option>' +
          dates.map(function(key){
            return '<option value="' + esc(key) + '">' + esc(dateMap[key]) + '</option>';
          }).join('');
      }

      var paperSelect = el('ikonPdfPaperSelect');
      if(paperSelect){
        paperSelect.innerHTML = '<option value="">Select Paper</option>';
        paperSelect.disabled = true;
      }
      var nameSearch = el('ikonPdfNameSearch');
      if(nameSearch) nameSearch.value = '';
      renderIkonPdfSummary();

      if(status){
        status.textContent = ikonPdfSummaryRows.length
          ? 'Records loaded. Date select karein, phir Paper select karein.'
          : 'Assignment Marks Summary sheet mein abhi koi student record nahi mila.';
      }
    })
    .catch(function(err){
      if(status) status.textContent = err && err.name === 'AbortError'
        ? 'Summary API timeout. Apps Script ka latest deployment check karein.'
        : (err.message || 'Summary load failed.');
    })
    .finally(function(){ clearTimeout(timeout); });
  };

  window.downloadIkonAdminMarksSummaryPDF = function(){
    var date = el('ikonPdfDateSelect') ? el('ikonPdfDateSelect').value : '';
    var dateLabel = el('ikonPdfDateSelect') && el('ikonPdfDateSelect').selectedOptions.length ? el('ikonPdfDateSelect').selectedOptions[0].textContent : ikonPdfDateLabel(date);
    var paper = el('ikonPdfPaperSelect') ? el('ikonPdfPaperSelect').value : '';
    var paperLabel = paper === '__ALL_PAPERS__' ? 'All Papers (Combined)' : paper;
    var nameQuery = el('ikonPdfNameSearch') ? el('ikonPdfNameSearch').value.trim() : '';
    var rows = getIkonPdfSelectedRows();

    if(!date || !paper){
      alert('PDF ke liye pehle Date aur Paper select karein.');
      return;
    }
    if(!rows.length){
      alert('Selected Date, Paper aur Name Search ke liye student records nahi mile.');
      return;
    }

    var cols = ikonPdfColumns();
    var table = '<table><thead><tr>' + cols.map(function(c){ return '<th>' + c[0] + '</th>'; }).join('') +
      '</tr></thead><tbody>' + rows.map(function(row){
        return '<tr>' + cols.map(function(c){ return '<td>' + esc(ikonPdfCell(row,c)) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table>';

    var w = window.open('', '_blank');
    if(!w){
      alert('PDF window blocked. Browser mein pop-ups allow karein.');
      return;
    }

    w.document.open();
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>IKON Assignment Result Summary</title>
      <style>
        @page{size:A4 landscape;margin:9mm}
        *{box-sizing:border-box}
        body{font-family:Arial,sans-serif;color:#172b4d;margin:0}
        .head{text-align:center;padding:0 0 16px}
        .head h1{font-size:25px;margin:0;font-weight:900}
        .head h2{font-size:16px;margin:7px 0 0}
        .date{font-size:25px;font-weight:900;margin-top:12px}
        .paper{text-align:center;font-size:13px;font-weight:700;margin:8px 0 5px}
        .filter{text-align:center;font-size:11px;color:#475569;margin:0 0 14px}
        table{width:100%;border-collapse:collapse;font-size:8.5px}
        th,td{border:1px solid #aebbd0;padding:6px 4px;text-align:center;white-space:nowrap}
        th{background:#eaf1ff;font-weight:800}
        tr:nth-child(even){background:#f7f9fc}
        @media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
      </style></head><body>
      <div class="head">
        <h1>IKON INSTITUTE</h1>
        <h2>ASSIGNMENT RESULT SUMMARY</h2>
        <div class="date">${esc(dateLabel)}</div>
      </div>
      <div class="paper">Paper: ${esc(paperLabel)}</div>
      <div class="filter">Student Name Search: ${esc(nameQuery || 'All Students')} · Total Records: ${rows.length}</div>
      ${table}
      <script>window.onload=function(){setTimeout(function(){window.print();},300);};<\/script>
      </body></html>`);
    w.document.close();
  };

  window.logoutIkonAssignmentAdmin = function(){
    adminToken = '';
    var panel = el('ikonPdfReportOverlay');
    if(panel) panel.style.display = 'none';
    var login = el('ikonPdfAdminLogin');
    if(login) login.style.display = 'none';
    document.body.style.overflow = '';
    ikonPdfSummaryRows = [];
  };
  // Existing admin review functions below retain access to this scoped token.
  var assignmentSubmissions=[];

  var assignmentSubmissions=[];
  window.loadIkonAssignmentReviews=function(){
    var box=el('ikonAdminReviewList');if(!box)return;box.textContent='Loading submissions...';
    fetch(SCRIPT_URL+'?action=assignmentAdminList&token='+encodeURIComponent(adminToken)+'&_='+Date.now(),{cache:'no-store'})
      .then(r=>r.json()).then(d=>{
        if(!d.success)throw new Error(d.message||'Review list unavailable.');
        assignmentSubmissions=d.submissions||[];
        var filter=el('ikonAdminPaperFilter');
        if(filter){var current=filter.value||'ALL';filter.innerHTML='<option value="ALL">All Papers</option>'+(d.papers||[]).map(p=>'<option value="'+esc(p)+'">'+esc(p)+'</option>').join('');filter.value=(d.papers||[]).includes(current)?current:'ALL';}
        var courseFilter=el('ikonAdminCourseFilter');if(courseFilter){var oldCourse=courseFilter.value||'ALL';var courses=Array.from(new Set(assignmentSubmissions.map(x=>String(x.COURSE||'').trim()).filter(Boolean))).sort();courseFilter.innerHTML='<option value="ALL">All Courses</option>'+courses.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join('');courseFilter.value=courses.includes(oldCourse)?oldCourse:'ALL';}
        window.renderIkonAssignmentReviews();
        window.loadIkonLevel5Reviews();
        var paperSelect=el('ikonLeaderboardPaper');
        if(paperSelect){var selected=paperSelect.value||'ALL';paperSelect.innerHTML='<option value="ALL">All Papers</option>'+(d.papers||[]).map(p=>'<option value="'+esc(p)+'">'+esc(p)+'</option>').join('');paperSelect.value=(d.papers||[]).includes(selected)?selected:'ALL';}
        var reportCourse=el('ikonLeaderboardCourse');if(reportCourse){var old=reportCourse.value||'ALL';reportCourse.innerHTML='<option value="ALL">All Courses</option>'+(d.courses||[]).map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join('');reportCourse.value=(d.courses||[]).includes(old)?old:'ALL';}
      }).catch(e=>{box.textContent=e.message;});
  };
  var level5Submissions=[];
  function ensureLevel5AdminBox(){
    var base=el('ikonAdminReviewList');if(!base)return null;
    var box=el('ikonLevel5AdminReviewList');
    if(!box){
      var section=document.createElement('section');section.id='ikonLevel5AdminReviewSection';
      section.style.cssText='margin:22px 0;padding:16px;border:1px solid #d8c8ff;border-radius:14px;background:#faf8ff';
      var title=document.createElement('h3');title.textContent='LEVEL 5 · DEFINE THE FEATURE — MANUAL REVIEW';title.style.cssText='margin:0 0 6px;color:#39236d';
      var sub=document.createElement('p');sub.textContent='Students ke typed definitions yahan milenge. Admin manually marks aur feedback enter kare.';sub.style.cssText='margin:0 0 12px;color:#475569';
      box=document.createElement('div');box.id='ikonLevel5AdminReviewList';
      section.append(title,sub,box);base.insertAdjacentElement('afterend',section);
    }
    return box;
  }
  window.loadIkonLevel5Reviews=function(){
    var box=ensureLevel5AdminBox();if(!box)return;box.textContent='Loading Level 5 definitions...';
    fetch(SCRIPT_URL+'?action=assignmentLevel5AdminList&token='+encodeURIComponent(adminToken)+'&_='+Date.now(),{cache:'no-store'})
      .then(r=>r.json()).then(d=>{if(!d.success)throw new Error(d.message||'Level 5 review list unavailable.');level5Submissions=d.submissions||[];window.renderIkonLevel5Reviews();})
      .catch(e=>{box.textContent=e.message;});
  };
  window.renderIkonLevel5Reviews=function(){
    var box=ensureLevel5AdminBox();if(!box)return;
    if(!level5Submissions.length){box.textContent='Abhi Level 5 ki koi definition submit nahi hui hai.';return;}
    box.innerHTML=level5Submissions.map(function(x){
      var status=String(x['REVIEW STATUS']||'PENDING').toUpperCase(),max=Number(x['MAXIMUM MARKS']||0),marks=x['ADMIN MARKS']===''?'':Number(x['ADMIN MARKS']);
      return '<article class="ikon-admin-review-card" style="margin:12px 0;padding:14px;border:1px solid #ddd6fe;border-radius:12px;background:#fff"><div class="ikon-admin-review-head"><div><b>'+esc(x['STUDENT NAME'])+'</b><small>'+esc(x['REG NO'])+' · '+esc(x.COURSE)+'</small></div><span>'+esc(status)+'</span></div><p><b>'+esc(x.PAPER)+' · '+esc(x['CHALLENGE ID'])+' · '+esc(x['ITEM ID'])+'</b></p><p style="font-weight:700">'+esc(x.QUESTION)+'</p><div style="padding:12px;border-radius:8px;background:#f1f5f9;white-space:pre-wrap;overflow-wrap:anywhere">'+esc(x['STUDENT ANSWER'])+'</div><div class="ikon-admin-review-fields" style="margin-top:12px"><label>Maximum Marks<input value="'+max+'" readonly></label><label>Admin Marks<input id="ikonL5Marks'+x.row+'" type="number" min="0" max="'+max+'" value="'+marks+'"></label><label>Decision<select id="ikonL5Decision'+x.row+'"><option value="APPROVED" '+(status==='APPROVED'?'selected':'')+'>Approve</option><option value="REVISION" '+(status==='REVISION'?'selected':'')+'>Request correction</option><option value="REJECTED" '+(status==='REJECTED'?'selected':'')+'>Reject</option></select></label><label>Feedback<textarea id="ikonL5Feedback'+x.row+'">'+esc(x['ADMIN FEEDBACK']||'')+'</textarea></label><button type="button" onclick="saveIkonLevel5Review('+x.row+','+max+')">Save Level 5 Review</button></div></article>';
    }).join('');
  };
  window.saveIkonLevel5Review=function(row,max){
    var marks=Number(el('ikonL5Marks'+row).value),decision=el('ikonL5Decision'+row).value;
    if(decision==='APPROVED'&&(!Number.isFinite(marks)||marks<0||marks>max)){alert('Marks 0 se '+max+' ke beech hone chahiye.');return;}
    fetch(SCRIPT_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'adminReviewLevel5',token:adminToken,row:row,decision:decision,marks:marks,feedback:el('ikonL5Feedback'+row).value,admin:'IKON Admin'})})
      .then(r=>r.json()).then(d=>{if(!d.success)throw new Error(d.message||'Level 5 review save failed.');alert(d.completed?'Review saved. Level 5 complete: '+d.completion.score+'/'+d.completion.total:'Review saved.');window.loadIkonLevel5Reviews();window.loadIkonAssignmentReviews();window.loadIkonAssignmentLeaderboard();})
      .catch(e=>alert(e.message));
  };

  window.renderIkonAssignmentReviews=function(){
    var box=el('ikonAdminReviewList');if(!box)return;
    var paper=el('ikonAdminPaperFilter')?el('ikonAdminPaperFilter').value:'ALL';
    var course=el('ikonAdminCourseFilter')?el('ikonAdminCourseFilter').value:'ALL';
    var level=el('ikonAdminLevelFilter')?el('ikonAdminLevelFilter').value:'ALL';
    var rows=assignmentSubmissions.filter(x=>(paper==='ALL'||String(x.PAPER||'')===paper)&&(course==='ALL'||String(x.COURSE||'')===course)&&(level==='ALL'||String(x.LEVEL||1)===level));
    if(!rows.length){box.textContent='Is paper ke liye koi submission nahi hai.';return;}
    box.innerHTML=rows.map(function(x){
      var max=Number(x['MAX MARKS']||0),obtained=Number(x['OBTAINED MARKS']||0),status=x['REVIEW STATUS']||'PENDING';
      return '<article class="ikon-admin-review-card"><div class="ikon-admin-review-head"><div><b>'+esc(x.NAME)+'</b><small>'+esc(x['REG NO'])+' · '+esc(x.COURSE)+'</small></div><span>'+esc(status)+'</span></div><p><b>'+esc(x.PAPER)+' · '+esc(x.TOPIC)+'</b></p><p><b>Level '+Number(x.LEVEL||1)+' · '+esc(x['LEVEL TITLE']||'Beginner')+'</b></p><p>'+esc(x['FILE NAME'])+'</p><a target="_blank" rel="noopener" href="'+esc(x['FILE URL'])+'">Open submitted file ↗</a><div class="ikon-admin-review-fields"><label>Maximum Marks<input value="'+max+'" readonly></label><label>Obtained Marks<input id="ikonObtainedMarks'+x.row+'" type="number" min="0" max="'+max+'" value="'+obtained+'"></label><label>Decision<select id="ikonDecision'+x.row+'"><option value="APPROVED" '+(status==='APPROVED'?'selected':'')+'>Approve</option><option value="REVISION" '+(status==='REVISION'?'selected':'')+'>Request correction</option><option value="REJECTED" '+(status==='REJECTED'?'selected':'')+'>Reject</option></select></label><label>Feedback<textarea id="ikonFeedback'+x.row+'">'+esc(x.FEEDBACK||'')+'</textarea></label><button type="button" onclick="saveIkonAssignmentReview('+x.row+','+max+')">Save Review</button></div></article>';
    }).join('');
  };
  window.saveIkonAssignmentReview=function(row,max){
    var obtained=Number(el('ikonObtainedMarks'+row).value),decision=el('ikonDecision'+row).value;
    if(decision==='APPROVED'&&(!Number.isFinite(obtained)||obtained<0||obtained>max)){alert('Obtained Marks 0 se '+max+' ke beech hone chahiye.');return;}
    fetch(SCRIPT_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'adminReviewAssignment',token:adminToken,row:row,decision:decision,obtainedMarks:obtained,feedback:el('ikonFeedback'+row).value,admin:'IKON Admin'})})
      .then(r=>r.json()).then(d=>{if(!d.success)throw new Error(d.message||'Review save failed.');alert('Review saved. Marks: '+(d.obtainedMarks==null?'—':d.obtainedMarks)+' / '+d.maxMarks);window.loadIkonAssignmentReviews();window.loadIkonAssignmentLeaderboard();})
      .catch(e=>alert(e.message));
  };
  window.loadIkonAssignmentLeaderboard=function(){
    var box=el('ikonLeaderboardTable');if(!box)return;box.textContent='Loading leaderboard...';
    var paper=el('ikonLeaderboardPaper')?el('ikonLeaderboardPaper').value:'ALL';
    var course=el('ikonLeaderboardCourse')?el('ikonLeaderboardCourse').value:'ALL';
    var limit=el('ikonLeaderboardLimit')?el('ikonLeaderboardLimit').value:'';
    fetch(SCRIPT_URL+'?action=assignmentLeaderboard&paper='+encodeURIComponent(paper)+'&course='+encodeURIComponent(course)+'&limit='+encodeURIComponent(limit)+'&_='+Date.now(),{cache:'no-store'})
      .then(r=>r.json()).then(d=>{if(!d.success)throw new Error(d.message||'Leaderboard unavailable.');
        box.innerHTML='<table class="ikon-lb-table"><thead><tr><th>Rank</th><th>Student</th><th>Course</th><th>Obtained</th><th>Maximum</th><th>Percentage</th><th>Assignments</th></tr></thead><tbody>'+d.leaderboard.map((x,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(x.name)+'<small>'+esc(x.regNo)+'</small></td><td>'+esc(x.course)+'</td><td>'+x.totalMarks+'</td><td>'+x.maxMarks+'</td><td>'+x.percentage+'%</td><td>'+x.completed+'</td></tr>').join('')+'</tbody></table>';
      }).catch(e=>{box.textContent=e.message;});
  };
  window.downloadIkonSubmissionPaperPDF=function(){
    var paper=el('ikonAdminPaperFilter')?el('ikonAdminPaperFilter').value:'ALL';
    var course=el('ikonAdminCourseFilter')?el('ikonAdminCourseFilter').value:'ALL';
    var level=el('ikonAdminLevelFilter')?el('ikonAdminLevelFilter').value:'ALL';
    var rows=assignmentSubmissions.filter(x=>(paper==='ALL'||String(x.PAPER||'')===paper)&&(course==='ALL'||String(x.COURSE||'')===course)&&(level==='ALL'||String(x.LEVEL||1)===level));
    if(!rows.length){alert('Selected paper ke liye submission record nahi hai.');return;}
    var title=(paper==='ALL'?'All Papers':'Paper: '+paper)+(course==='ALL'?'':' · Course: '+course)+(level==='ALL'?'':' · Level '+level);
    var body='<table><thead><tr><th>Student</th><th>Reg No</th><th>Course</th><th>Paper</th><th>Topic</th><th>Level</th><th>Maximum</th><th>Obtained</th><th>Status</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+esc(x.NAME)+'</td><td>'+esc(x['REG NO'])+'</td><td>'+esc(x.COURSE)+'</td><td>'+esc(x.PAPER)+'</td><td>'+esc(x.TOPIC)+'</td><td>'+Number(x.LEVEL||1)+' · '+esc(x['LEVEL TITLE']||'Beginner')+'</td><td>'+Number(x['MAX MARKS']||0)+'</td><td>'+Number(x['OBTAINED MARKS']||0)+'</td><td>'+esc(x['REVIEW STATUS']||'PENDING')+'</td></tr>').join('')+'</tbody></table>';
    var w=window.open('','_blank');if(!w){alert('PDF print window blocked. Please allow popups.');return;}
    w.document.write('<!doctype html><html><head><title>IKON Assignment Submissions - '+esc(title)+'</title><style>body{font-family:Arial;padding:24px;color:#17233b}h1,h2{text-align:center}table{width:100%;border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left;font-size:12px}th{background:#eaf1ff}</style></head><body><h1>IKON INSTITUTE</h1><h2>ASSIGNMENT SUBMISSION REPORT</h2><h3>'+esc(title)+'</h3>'+body+'<p>Generated: '+new Date().toLocaleString()+'</p><script>window.onload=function(){window.print();};<\/script></body></html>');w.document.close();
  };
  window.downloadIkonPaperPDF=function(){
    var area=el('ikonLeaderboardPrintArea'),table=el('ikonLeaderboardTable');
    if(!area||!table||!table.querySelector('table')){alert('Pehle paper select karke report load karein.');return;}
    var paper=el('ikonLeaderboardPaper')?el('ikonLeaderboardPaper').value:'ALL';
    var course=el('ikonLeaderboardCourse')?el('ikonLeaderboardCourse').value:'ALL';
    var title=(paper==='ALL'?'All Papers':'Paper: '+paper)+(course==='ALL'?'':' · Course: '+course);
    var w=window.open('','_blank');if(!w){alert('PDF print window blocked. Please allow popups.');return;}
    w.document.write('<!doctype html><html><head><title>IKON Assignment Marks - '+esc(title)+'</title><style>body{font-family:Arial;padding:24px;color:#17233b}h1,h2{text-align:center}table{width:100%;border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:9px;text-align:left}th{background:#eaf1ff}small{display:block;color:#64748b;font-size:10px}</style></head><body><h1>IKON INSTITUTE</h1><h2>3-LEVEL ASSIGNMENT PERFORMANCE REPORT</h2><h3>'+esc(title)+'</h3>'+area.innerHTML+'<p>Generated: '+new Date().toLocaleString()+'</p><script>window.onload=function(){window.print();};<\/script></body></html>');w.document.close();
  };
  window.downloadIkonLeaderboardPDF=function(){
    var area=el('ikonLeaderboardPrintArea');if(!area||!el('ikonLeaderboardTable').querySelector('table')){alert('Pehle leaderboard load karein.');return;}
    var w=window.open('','_blank');if(!w){alert('PDF print window blocked. Please allow popups.');return;}
    w.document.write('<!doctype html><html><head><title>IKON Student Leaderboard</title><style>body{font-family:Arial;padding:24px;color:#17233b}h1,h2{text-align:center}table{width:100%;border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:9px;text-align:left}th{background:#eaf1ff}small{display:block;color:#64748b;font-size:10px}</style></head><body><h1>IKON INSTITUTE</h1><h2>3-LEVEL ASSIGNMENT PERFORMANCE</h2>'+area.innerHTML+'<p>Generated: '+new Date().toLocaleString()+'</p><script>window.onload=function(){window.print();};<\/script></body></html>');w.document.close();
  };
  // The shared IKON logo handler above owns the 3-tap and 5-tap
  // sequences. Keep the assignment login and PDF/report functions here.
})();
/* IKON UPDATE: Larger puzzle and practical question text */
(function(){
  if(document.getElementById('ikon-large-puzzle-practical-question-text')) return;
  var style=document.createElement('style');
  style.id='ikon-large-puzzle-practical-question-text';
  style.textContent=`
    /* Word-grid / puzzle question prompt */
    .ikon-weekly-shell .ikon-puzzle-question,
    .ikon-weekly-shell .ikon-level-panel .ikon-puzzle-question {
      font-size:clamp(21px,2.5vw,25px)!important;
      font-weight:800!important;
      line-height:1.65!important;
      color:#17365f!important;
    }
    /* Practical task title and instruction */
    .ikon-weekly-shell .ikon-practical-task-card>b {
      font-size:clamp(21px,2.3vw,24px)!important;
      line-height:1.55!important;
    }
    .ikon-weekly-shell .ikon-practical-task-card>p {
      font-size:clamp(19px,2.1vw,22px)!important;
      line-height:1.8!important;
    }
    /* Other game question prompts, including shuffle/riddle-style tasks */
    .ikon-weekly-shell .ikon-game-question {
      font-size:clamp(20px,2.3vw,23px)!important;
      line-height:1.7!important;
      font-weight:750!important;
    }
    @media(max-width:600px){
      .ikon-weekly-shell .ikon-puzzle-question,
      .ikon-weekly-shell .ikon-level-panel .ikon-puzzle-question {
        font-size:20px!important;line-height:1.65!important;
      }
      .ikon-weekly-shell .ikon-practical-task-card>b {font-size:20px!important;}
      .ikon-weekly-shell .ikon-practical-task-card>p {font-size:19px!important;}
      .ikon-weekly-shell .ikon-game-question {font-size:19px!important;}
    }
  `;
  (document.head||document.documentElement).appendChild(style);
})();
//====================================================
// IKON ASSIGNMENT - PROFESSIONAL A4 RESULT PDF
// Uses Assignment Marks Summary; no other portal flow changed.
//====================================================
window.downloadIkonAssignmentResultPDF = async function(regNo){
  const reg=String(regNo||'').trim().toUpperCase();
  if(!reg){alert('Registration Number missing.');return;}
  const base=typeof SCRIPT_URL!=='undefined'?SCRIPT_URL:'';
  if(!base){alert('Apps Script URL not found.');return;}
  try{
    const res=await fetch(base+'?action=assignmentResultSummary&regNo='+encodeURIComponent(reg)+'&_='+Date.now(),{cache:'no-store'});
    const data=await res.json();
    if(!data.success) throw new Error(data.message||'Result load nahi hua.');
    if(!data.rows||!data.rows.length) throw new Error('Is Registration Number ka result Summary sheet mein nahi mila.');
    const esc=v=>String(v==null||v===''?'--':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const rows=data.rows;
    const first=rows[0];
    const tableRows=rows.map((r,i)=>`<tr><td>${i+1}</td><td>${esc(r.paper)}</td><td>${esc(r.challengeId)}</td><td>${esc(r.l1)} / ${esc(r.l1t)}</td><td>${esc(r.l2)} / ${esc(r.l2t)}</td><td>${esc(r.l3)} / ${esc(r.l3t)}</td><td>${esc(r.l4)} / ${esc(r.l4t)}</td><td>${esc(r.l5)} / ${esc(r.l5t)}</td><td>${esc(r.practical)} / ${esc(r.practicalTotal)}</td><td><b>${esc(r.grand)}</b></td><td>${esc(r.percentage)}%</td><td>${esc(r.result)}</td></tr>`).join('');
    const w=window.open('','_blank'); if(!w) throw new Error('Please allow pop-ups to download PDF.');
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>IKON Assignment Result - ${esc(reg)}</title><style>@page{size:A4 landscape;margin:12mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#172033;margin:0}.head{background:#142b52;color:#fff;padding:18px 22px;border-radius:8px}.head h1{margin:0;font-size:22px;letter-spacing:1px}.head p{margin:5px 0 0;font-size:11px}.student{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin:16px 0}.field{border:1px solid #d9e0eb;padding:9px;border-radius:6px;font-size:11px}.field b{display:block;color:#64748b;font-size:9px;text-transform:uppercase;margin-bottom:4px}.section{font-size:13px;font-weight:bold;margin:14px 0 8px}table{width:100%;border-collapse:collapse;font-size:9px}th{background:#eaf0f8;color:#1e3152;text-align:left}th,td{border:1px solid #cfd7e3;padding:7px 5px}tr:nth-child(even){background:#f8fafc}.note{font-size:9px;color:#64748b;margin-top:18px}.sign{display:flex;justify-content:space-between;margin-top:38px;font-size:10px}.sign span{border-top:1px solid #64748b;padding-top:6px;width:150px;text-align:center}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body><div class="head"><h1>IKON INSTITUTE</h1><p>A SYMBOL OF SUCCESS · ASSIGNMENT PERFORMANCE REPORT</p></div><div class="student"><div class="field"><b>Student Name</b>${esc(first.name)}</div><div class="field"><b>Registration Number</b>${esc(first.regNo)}</div><div class="field"><b>Course</b>${esc(first.course)}</div></div><div class="section">LEVEL-WISE PERFORMANCE</div><table><thead><tr><th>#</th><th>Paper</th><th>Challenge ID</th><th>Level 1 MCQ</th><th>Level 2 Word Find</th><th>Level 3 Practical</th><th>Level 4 Paheli</th><th>Level 5 Define</th><th>Practical</th><th>Grand Total</th><th>%</th><th>Result</th></tr></thead><tbody>${tableRows}</tbody></table><div class="note">Level 3 practical task marks are shown as recorded in the Summary. This report is generated from Assignment Marks Summary.</div><div class="sign"><span>Instructor Signature</span><span>IKON Management</span></div><script>window.onload=()=>setTimeout(()=>window.print(),400);<\/script></body></html>`);
    w.document.close();
  }catch(err){alert('PDF Error: '+err.message);}
};



/* Assignment tab/window cancellation guard removed: restored previous behaviour. */
