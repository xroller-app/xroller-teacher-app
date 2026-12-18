/* X Roller — «التحكم في بنان»: أيقونة لكل خدمة من خدمات بنان كما هي في حساب المعلم.
   قراءة فقط: كل رابط يفتح شاشة بنان الحقيقية، ولا يوجد أي إرسال أو تعديل من هنا. */
(function () {
  var B = 'https://banan-bls.com/ControlPanel/';
  var GROUPS = [
    { t: 'الإدارة الصفية', i: '🏫', links: [
      ['جدول الحصص', 'Services/TimeTable/TeacherTimeTable.php'],
      ['إدارة الحصة', 'Services/SessionManagement/SessionManage.php'],
      ['تقرير إدارة الحصص', 'Services/SessionManagement/SessionManageRep.php'],
      ['أعذار الحصص', 'Services/SessionManagement/SessionExcuses.php']
    ] },
    { t: 'الفصول الافتراضية', i: '🎥', links: [
      ['عرض الفصول', 'Services/VirtualClasses/VirtualClassesEdit.php'],
      ['إنشاء فصل', 'Services/VirtualClasses/VirtualClassesInsert.php'],
      ['إدارة الفصول', 'Services/VirtualClasses/VirtualClassesManage.php'],
      ['تقرير الحضور', 'Services/VirtualClasses/VirtualClassesReport1.php']
    ] },
    { t: 'تحضير الدروس', i: '📝', links: [
      ['تحضير درس جديد', 'Services/PrepareLessons/AddLessonPrepare.php'],
      ['عرض/تعديل التحضير', 'Services/PrepareLessons/LessonPrepareShow.php']
    ] },
    { t: 'الواجبات والإختبارات الإلكترونية', i: '🧪', links: [
      ['إنشاء واجب أو اختبار', 'Services/EHomeworks/AddEhomeworks.php'],
      ['إضافة بنك الأسئلة', 'Services/EHomeworks/AddQuestions.php'],
      ['استيراد بنك الأسئلة', 'Services/EHomeworks/ImportQuestionsBank.php']
    ] },
    { t: 'الواجبات اليومية', i: '📚', links: [
      ['إضافة الواجبات اليومية', 'Services/HomeWorksTable/AddHomeWorkTable.php'],
      ['عرض/تعديل الواجبات اليومية', 'Services/HomeWorksTable/ShowHomeWorkTable.php']
    ] },
    { t: 'المكتبة الرقمية', i: '🗂️', links: [
      ['إضافة / تعديل المكتبة', 'Services/Library/TeacherLibraryInsert.php']
    ] },
    { t: 'مجموعات التواصل', i: '💬', links: [
      ['مجموعات التواصل للمعلم', 'Services/CommunicationForums/CommunicationForumTeacher.php']
    ] },
    { t: 'المساءلات', i: '⚖️', links: [
      ['مساءلات المعلم', 'Services/Accountabilities/AccountabilityShowStep2.php']
    ] },
    { t: 'تقييم الأداء', i: '📊', links: [
      ['نماذج تقييم الأداء', 'Services/Forms/UserForms.php']
    ] },
    { t: 'الدورات التدريبية', i: '🎓', links: [
      ['قوائم الدورات', 'Services/TrainingCourses/CoursesShow.php'],
      ['إدارة الدورات المباشرة', 'Services/TrainingCourses/CoursesManage.php']
    ] },
    { t: 'المقرأة الإلكترونية', i: '📖', links: [
      ['عرض وإدارة الجلسات', 'Services/MaqraaModule/MaqraaAcceptTeacher.php'],
      ['رصد درجات الاختبار', 'Services/MaqraaModule/MaqraaExamGrading.php']
    ] },
    { t: 'الاستبيانات', i: '🗳️', links: [
      ['الاستبيانات', 'Services/Surveys/SurveysShow.php']
    ] },
    { t: 'الخدمات الإدارية', i: '🗃️', links: [
      ['خدمات الإفادة', 'Services/Statements/StatementShowStep2.php'],
      ['التعاميم والقرارات', 'Services/Circulars/CircularShow.php'],
      ['اجتماعات الطاقم المدرسي', 'Services/StaffMeeting/StaffMeetingShow.php'],
      ['اجتماعات المجموعات المهنية', 'Services/ScheduledStaffMeeting/ShStaffMeetingShow.php'],
      ['استمارات تحويل الطلاب', 'Services/StudentForms/StudentNewForm.php'],
      ['تذكرة دعم فني', 'Services/TicketSupport/AddTicket.php']
    ] },
    { t: 'الخطة التشغيلية', i: '🧭', links: [
      ['عرض البرامج التابعة', 'Services/OperationalPlan/MonitoredPrograms.php'],
      ['الخطة العامة', 'Services/Plans/GeneralPlan.php'],
      ['الخطة الأسبوعية', 'Services/Plans/WeeklyPlan.php']
    ] },
    { t: 'اختبر نفسك', i: '✅', links: [
      ['تقرير الاختبارات الذاتية', 'Services/SelfExams/StSelfEExamsReport1.php']
    ] },
    { t: 'ملف الإنجاز', i: '🏅', links: [
      ['ملف الانجاز', 'EmployeeData/AchievementFile/AchievementFileData.php']
    ] },
    { t: 'Microsoft Teams', i: '👥', links: [
      ['حسابك في Teams', 'Services/MicrosoftTeams/ShowAccountInfo.php']
    ] }
  ];

  function url(p) { return B + p; }

  V.bananhub = function () {
    if (!S.auth) return shell(head('التحكم في بنان', '') + '<div class="card"><div class="sub">هذه الشاشة للمالك فقط — سجّل الدخول بحساب المالك</div></div>');
    var cards = GROUPS.map(function (g) {
      var links = g.links.map(function (l) {
        return '<a class="btn sm ghost" style="text-decoration:none;margin:4px 4px 0 0;display:inline-flex" href="' + url(l[1]) + '" target="_blank" rel="noopener noreferrer">' + esc(l[0]) + '</a>';
      }).join('');
      return '<div class="card"><div style="display:flex;align-items:center;gap:10px"><span style="font-size:26px;line-height:1">' + g.i + '</span><h2 style="margin:0">' + esc(g.t) + '</h2></div>'
        + '<div style="margin-top:10px">' + links + '</div></div>';
    }).join('');
    return shell(head('التحكم في بنان', 'كل خدمة من خدمات بنان كما هي في حسابك — الضغط يفتح شاشة بنان الحقيقية في تاب جديد · قراءة فقط') +
      '<div class="note">هذه الشاشة لا ترسل ولا تعدّل أي شيء في بنان. كل زر يفتح بنان نفسه بحسابك.</div>' +
      '<div class="grid g2" style="gap:14px">' + cards + '</div>');
  };

  try {
    var has = false;
    for (var i = 0; i < nav.length; i++) if (nav[i][0] === 'bananhub') has = true;
    if (!has) {
      var at = -1;
      for (var k = 0; k < nav.length; k++) if (nav[k][0] === 'banan') at = k;
      if (at >= 0) nav.splice(at + 1, 0, ['bananhub', 'التحكم في بنان', 'ref']);
      else nav.push(['bananhub', 'التحكم في بنان', 'ref']);
    }
  } catch (e) {}
})();
