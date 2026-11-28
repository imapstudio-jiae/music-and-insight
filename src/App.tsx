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
    isLoading,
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
    modal?.type === 'pin-teacher' || (modal?.type === 'pin-student' && pinStudent !== null);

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
