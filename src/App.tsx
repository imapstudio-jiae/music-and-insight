import React from 'react';
import { LandingPage } from './components/auth/LandingPage';
import { PinModal } from './components/auth/PinModal';
import { ToastContainer } from './components/common/ToastContainer';
import { StudentDashboard } from './components/dashboard/StudentDashboard';
import { Header } from './components/layout/Header';
import { GrowthReportView } from './components/report/GrowthReportView';
import { TeacherDashboard } from './components/teacher/TeacherDashboard';
import { TEACHER_PIN } from './constants/defaults';
import { AppProvider, useApp } from './context/AppContext';

const AppShell: React.FC = () => {
  const {
    students,
    themeMode,
    activeView,
    activeStudent,
    isLoading,
    isShareMode,
    modal,
    openPinStudent,
    openPinTeacher,
    closeModal,
    loginAsStudent,
    loginAsTeacher,
  } = useApp();

  const pinStudent =
    modal?.type === 'pin-student'
      ? students.find((s) => s.id === modal.studentId) ?? null
      : null;
  const isPinModalOpen =
    !isShareMode &&
    (modal?.type === 'pin-teacher' ||
      (modal?.type === 'pin-student' && pinStudent !== null));

  return (
    <div className="app-shell" data-theme={themeMode}>
      <Header onOpenTeacherLogin={openPinTeacher} />

      {isLoading ? (
        <div className="mx-auto flex w-full max-w-6xl items-center justify-center py-28 px-4">
          <div className="text-center space-y-2">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900" />
            <p className="text-base font-medium text-slate-500">
              Music &amp; Insight 데이터를 불러오는 중...
            </p>
          </div>
        </div>
      ) : isShareMode ? (
        activeStudent ? (
          <GrowthReportView />
        ) : (
          <main className="mx-auto w-full max-w-3xl px-4 py-16 text-center">
            <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm space-y-2">
              <h1 className="text-xl font-extrabold text-slate-900">
                공유된 포트폴리오를 찾을 수 없습니다
              </h1>
              <p className="text-sm text-slate-500">
                링크 주소가 올바른지 확인하거나 담당 강사에게 새 공유 링크를 요청해 주세요.
              </p>
            </div>
          </main>
        )
      ) : (
        <>
          {activeView === 'landing' && (
            <LandingPage onSelectStudent={(student) => openPinStudent(student.id)} />
          )}
          {activeView === 'student-dashboard' && <StudentDashboard />}
          {activeView === 'report' && <GrowthReportView />}
          {activeView === 'teacher' && <TeacherDashboard />}
        </>
      )}

      {!isShareMode && (
        <PinModal
          isOpen={isPinModalOpen}
          mode={modal?.type === 'pin-teacher' ? 'teacher' : 'student'}
          targetName={
            modal?.type === 'pin-teacher'
              ? '선생님 관리 모드'
              : pinStudent?.name ?? ''
          }
          targetDivision={
            modal?.type === 'pin-student' ? pinStudent?.division : undefined
          }
          expectedPin={
            modal?.type === 'pin-teacher'
              ? TEACHER_PIN
              : pinStudent?.pin ?? ''
          }
          onSuccess={() => {
            if (modal?.type === 'pin-teacher') {
              loginAsTeacher();
            } else if (modal?.type === 'pin-student' && pinStudent) {
              loginAsStudent(pinStudent.id);
            }
          }}
          onClose={closeModal}
        />
      )}

      <ToastContainer />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
};

export default App;
