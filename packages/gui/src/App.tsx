import React, { useState, useEffect } from 'react';
import { WorkflowDesigner } from './components/WorkflowDesigner';
import { OnboardingWizard } from './components/OnboardingWizard';
import { Toaster } from 'sonner';
import './styles/globals.css';

function App() {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [currentWorkflow, setCurrentWorkflow] = useState(null);

  useEffect(() => {
    // Check if user is new (no workflows saved)
    const hasSeenOnboarding = localStorage.getItem('hasSeenOnboarding');
    if (!hasSeenOnboarding) {
      setShowOnboarding(true);
    }
  }, []);

  const handleOnboardingComplete = () => {
    localStorage.setItem('hasSeenOnboarding', 'true');
    setShowOnboarding(false);
  };

  const handleOnboardingSkip = () => {
    localStorage.setItem('hasSeenOnboarding', 'skipped');
    setShowOnboarding(false);
  };

  const handleSaveWorkflow = async (workflow: any) => {
    try {
      // Save to backend
      const response = await fetch('/api/workflows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(workflow),
      });
      
      if (response.ok) {
        const saved = await response.json();
        setCurrentWorkflow(saved);
        
        // Save to local storage as backup
        const workflows = JSON.parse(localStorage.getItem('workflows') || '[]');
        workflows.push(saved);
        localStorage.setItem('workflows', JSON.stringify(workflows));
      }
    } catch (error) {
      console.error('Failed to save workflow:', error);
      // Fallback to local storage only
      const workflows = JSON.parse(localStorage.getItem('workflows') || '[]');
      workflows.push(workflow);
      localStorage.setItem('workflows', JSON.stringify(workflows));
    }
  };

  const handleExecuteWorkflow = async (workflow: any) => {
    try {
      const response = await fetch('/api/workflows/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(workflow),
      });
      
      if (response.ok) {
        const execution = await response.json();
        console.log('Workflow execution started:', execution);
      }
    } catch (error) {
      console.error('Failed to execute workflow:', error);
    }
  };

  return (
    <div className="App h-screen overflow-hidden bg-gray-50">
      {/* Main Application */}
      <WorkflowDesigner
        onSave={handleSaveWorkflow}
        onExecute={handleExecuteWorkflow}
        initialWorkflow={currentWorkflow}
      />
      
      {/* Onboarding Wizard */}
      {showOnboarding && (
        <OnboardingWizard
          onComplete={handleOnboardingComplete}
          onSkip={handleOnboardingSkip}
        />
      )}
      
      {/* Toast Notifications */}
      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#fff',
            color: '#333',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
          },
        }}
      />
    </div>
  );
}

export default App;
