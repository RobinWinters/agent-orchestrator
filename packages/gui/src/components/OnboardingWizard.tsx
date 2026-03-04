import React, { useState, useEffect } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  X,
  CheckCircle,
  ArrowRight,
  Sparkles,
  Rocket,
  BookOpen,
  Target,
  Zap,
  HelpCircle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  content: React.ReactNode;
  action?: () => void;
  interactive?: boolean;
  icon: React.ReactNode;
}

interface OnboardingWizardProps {
  onComplete: () => void;
  onSkip: () => void;
}

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  onComplete,
  onSkip,
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [userProgress, setUserProgress] = useState({
    draggedNode: false,
    connectedNodes: false,
    configuredNode: false,
    executedWorkflow: false,
  });

  const steps: OnboardingStep[] = [
    {
      id: 'welcome',
      title: 'Welcome to Workflow Designer! 🎉',
      description: "Let's build your first AI workflow in just a few minutes",
      icon: <Rocket className="w-6 h-6" />,
      content: (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-6 rounded-xl">
            <h3 className="text-lg font-semibold mb-3">What you'll learn:</h3>
            <ul className="space-y-2">
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" />
                <span>How to drag and drop tools onto the canvas</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" />
                <span>Connect tools to create workflows</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" />
                <span>Configure tools without writing code</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" />
                <span>Execute and monitor your workflows</span>
              </li>
            </ul>
          </div>
          <div className="text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-yellow-100 text-yellow-800 rounded-full text-sm">
              <Sparkles className="w-4 h-4" />
              This takes only 3 minutes!
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'drag_drop',
      title: 'Drag & Drop Tools',
      description: 'Try dragging a tool from the sidebar to the canvas',
      icon: <Target className="w-6 h-6" />,
      interactive: true,
      content: (
        <div className="space-y-4">
          <div className="relative">
            <div className="absolute -left-2 top-0 animate-bounce">
              <div className="bg-blue-500 text-white rounded-full p-2">
                <ArrowRight className="w-4 h-4" />
              </div>
            </div>
            <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4 ml-8">
              <p className="text-sm">
                <strong>Your turn!</strong> Drag the "List Directory" tool from the sidebar onto the canvas.
              </p>
            </div>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-medium mb-2 flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-gray-500" />
              Hint
            </h4>
            <p className="text-sm text-gray-600">
              Look for the 📁 icon in the sidebar. Click and hold, then drag it to the center of the canvas.
            </p>
          </div>
          {userProgress.draggedNode && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-green-50 border-2 border-green-300 rounded-lg p-4"
            >
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <span className="font-medium text-green-800">Great job! You've added your first tool!</span>
              </div>
            </motion.div>
          )}
        </div>
      ),
    },
    {
      id: 'connect',
      title: 'Connect Tools',
      description: 'Learn how to connect tools to create a workflow',
      icon: <Zap className="w-6 h-6" />,
      interactive: true,
      content: (
        <div className="space-y-4">
          <div className="bg-purple-50 border-2 border-purple-200 rounded-lg p-4">
            <p className="text-sm">
              <strong>Next step:</strong> Connect the Start node to your new tool by dragging from the blue dot.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white border rounded-lg p-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-3 h-3 bg-blue-500 rounded-full" />
                <span className="text-sm font-medium">Source Handle</span>
              </div>
              <p className="text-xs text-gray-600">Click and drag from here</p>
            </div>
            <div className="bg-white border rounded-lg p-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-3 h-3 bg-gray-400 rounded-full" />
                <span className="text-sm font-medium">Target Handle</span>
              </div>
              <p className="text-xs text-gray-600">Drop the connection here</p>
            </div>
          </div>
          {userProgress.connectedNodes && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-green-50 border-2 border-green-300 rounded-lg p-4"
            >
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <span className="font-medium text-green-800">Perfect! Your workflow is taking shape!</span>
              </div>
            </motion.div>
          )}
        </div>
      ),
    },
    {
      id: 'configure',
      title: 'Configure Tools',
      description: 'Click on a tool to configure its parameters',
      icon: <BookOpen className="w-6 h-6" />,
      interactive: true,
      content: (
        <div className="space-y-4">
          <div className="bg-yellow-50 border-2 border-yellow-200 rounded-lg p-4">
            <p className="text-sm">
              <strong>Try it:</strong> Click on your tool to open the configuration panel.
            </p>
          </div>
          <div className="bg-white border rounded-lg p-4">
            <h4 className="font-medium mb-3">Configuration Tips:</h4>
            <ul className="space-y-2 text-sm">
              <li className="flex items-start gap-2">
                <span className="text-blue-500">•</span>
                <span>Required fields are marked with a red asterisk (*)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-500">•</span>
                <span>Click the help icon for field descriptions</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-500">•</span>
                <span>Use the Variable button to reference other tool outputs</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-500">•</span>
                <span>Switch to JSON view for advanced editing</span>
              </li>
            </ul>
          </div>
          {userProgress.configuredNode && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-green-50 border-2 border-green-300 rounded-lg p-4"
            >
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <span className="font-medium text-green-800">Excellent! Your tool is configured!</span>
              </div>
            </motion.div>
          )}
        </div>
      ),
    },
    {
      id: 'execute',
      title: 'Execute Your Workflow',
      description: 'Run your workflow and see it in action',
      icon: <Rocket className="w-6 h-6" />,
      interactive: true,
      content: (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-green-50 to-blue-50 border-2 border-green-200 rounded-lg p-4">
            <p className="text-sm">
              <strong>Final step:</strong> Click the Play button in the toolbar to execute your workflow!
            </p>
          </div>
          <div className="bg-white border rounded-lg p-4">
            <h4 className="font-medium mb-3">What happens when you execute:</h4>
            <ol className="space-y-2 text-sm">
              <li className="flex items-start gap-2">
                <span className="font-medium text-blue-600">1.</span>
                <span>Tools light up blue when running</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-medium text-blue-600">2.</span>
                <span>Progress bars show execution status</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-medium text-blue-600">3.</span>
                <span>Tools turn green when completed</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-medium text-blue-600">4.</span>
                <span>Results appear in the execution log</span>
              </li>
            </ol>
          </div>
          {userProgress.executedWorkflow && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-green-50 border-2 border-green-300 rounded-lg p-4"
            >
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <span className="font-medium text-green-800">Amazing! You've run your first workflow!</span>
              </div>
            </motion.div>
          )}
        </div>
      ),
    },
    {
      id: 'complete',
      title: "You're Ready! 🎊",
      description: 'Congratulations on completing the tutorial',
      icon: <Sparkles className="w-6 h-6" />,
      content: (
        <div className="space-y-4">
          <div className="text-center mb-4">
            <div className="text-6xl mb-4">🏆</div>
            <h3 className="text-xl font-bold mb-2">Workflow Designer Pro!</h3>
            <p className="text-gray-600">You've mastered the basics</p>
          </div>
          <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-6">
            <h4 className="font-semibold mb-3">What's next?</h4>
            <div className="space-y-3">
              <button className="w-full text-left p-3 bg-white rounded-lg hover:shadow-md transition-shadow">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <BookOpen className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <div className="font-medium">Explore Templates</div>
                    <div className="text-xs text-gray-500">Start with pre-built workflows</div>
                  </div>
                </div>
              </button>
              <button className="w-full text-left p-3 bg-white rounded-lg hover:shadow-md transition-shadow">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <Zap className="w-4 h-4 text-purple-600" />
                  </div>
                  <div>
                    <div className="font-medium">Advanced Features</div>
                    <div className="text-xs text-gray-500">Learn about loops and conditions</div>
                  </div>
                </div>
              </button>
              <button className="w-full text-left p-3 bg-white rounded-lg hover:shadow-md transition-shadow">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <HelpCircle className="w-4 h-4 text-green-600" />
                  </div>
                  <div>
                    <div className="font-medium">Get Help</div>
                    <div className="text-xs text-gray-500">Join our community</div>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      ),
      action: () => {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });
        setTimeout(onComplete, 2000);
      },
    },
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCompletedSteps(prev => new Set([...prev, currentStep]));
      setCurrentStep(currentStep + 1);
    } else {
      steps[currentStep].action?.();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const currentStepData = steps[currentStep];
  const progress = ((currentStep + 1) / steps.length) * 100;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                {currentStepData.icon}
              </div>
              <div>
                <h2 className="text-xl font-bold">{currentStepData.title}</h2>
                <p className="text-sm text-gray-500">{currentStepData.description}</p>
              </div>
            </div>
            <button
              onClick={onSkip}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>
          
          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-gray-500">
              <span>Step {currentStep + 1} of {steps.length}</span>
              <span>{Math.round(progress)}% Complete</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full"
              />
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 p-6 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              {currentStepData.content}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <button
              onClick={handlePrev}
              disabled={currentStep === 0}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 disabled:text-gray-300 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </button>
            
            <div className="flex gap-2">
              {steps.map((_, index) => (
                <div
                  key={index}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    index === currentStep
                      ? 'bg-blue-500'
                      : completedSteps.has(index)
                      ? 'bg-green-500'
                      : 'bg-gray-300'
                  }`}
                />
              ))}
            </div>
            
            <button
              onClick={handleNext}
              className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 flex items-center gap-2"
            >
              {currentStep === steps.length - 1 ? 'Get Started' : 'Next'}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
