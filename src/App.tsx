import React, { useState } from 'react';
import { LandingPage } from './components/auth/LandingPage';
import { PinModal } from './components/auth/PinModal';
import { ToastContainer } from './components/common/ToastContainer';
import { StudentDashboard } from './components/dashboard/StudentDashboard';
import { Header } from './components/layout/Header';
import { GrowthReportView } from './components/report/GrowthReportView';
import { TeacherDashboard } from './components/teacher/TeacherDashboard';
import { TEACHER_PIN } from './constants/defaults';
import { AppProvider, useApp } from './context/AppContext';
import type { Student } from './types';

const AppShell: React.FC = () => {
  const {
    themeMode,
    activeView,
    isLoading,
    loginAsStudent,
    loginAsTeacher,
  } = useApp();

  const [pinTarget, setPinTarget] = useState<
    | { mode: 'student'; student: Student }
    | { mode: 'teacher' }
    | null
  >(null);

  return (
    <div className="app-shell" data-theme={themeMode}>
      <Header onOpenTeacherLogin={() => setPinTarget({ mode: 'teacher' })} />

      {isLoading ? (
        <div className="mx-auto flex max-w-6xl items-center justify-center py-28 px-4">
          <div className="text-center space-y-2">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900" />
            <p className="text-sm font-medium text-slate-500">
              Music &amp; Insight 데이터를 불러오는 중...
            </p>
          </div>
        </div>
      ) : (
        <>
          {activeView === 'landing' && (
            <LandingPage
              onSelectStudent={(student) => setPinTarget({ mode: 'student', student })}
            />
          )}
          {activeView === 'student-dashboard' && <StudentDashboard />}
          {activeView === 'report' && <GrowthReportView />}
          {activeView === 'teacher' && <TeacherDashboard />}
        </>
      )}

      <PinModal
        isOpen={pinTarget !== null}
        mode={pinTarget?.mode ?? 'student'}
        targetName={
          pinTarget?.mode === 'teacher'
            ? '선생님 관리 모드'
            : pinTarget?.student.name ?? ''
        }
        targetDivision={
          pinTarget?.mode === 'student' ? pinTarget.student.division : undefined
        }
        expectedPin={
          pinTarget?.mode === 'teacher'
            ? TEACHER_PIN
            : pinTarget?.student.pin ?? ''
        }
        onSuccess={() => {
          if (!pinTarget) return;
          if (pinTarget.mode === 'teacher') {
            loginAsTeacher();
          } else {
            loginAsStudent(pinTarget.student.id);
          }
          setPinTarget(null);
        }}
        onClose={() => setPinTarget(null)}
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

