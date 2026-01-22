import React, { useState } from 'react';
import { ViewMode, UserSummary } from './types';
import { FileUploader } from './components/FileUploader';
import { Dashboard } from './components/Dashboard';
import { parseCSV, processData, generateMockCsv } from './services/dataService';
import { Footer } from './components/Footer';

const App: React.FC = () => {
  const [view, setView] = useState<ViewMode>(ViewMode.UPLOAD);
  const [userData, setUserData] = useState<UserSummary[]>([]);

  const handleFileLoaded = (content: string) => {
    try {
      const rows = parseCSV(content);
      const processed = processData(rows);
      setUserData(processed);
      if (processed.length > 0) {
        setView(ViewMode.DASHBOARD);
      } else {
        alert("No valid user data found in CSV.");
      }
    } catch (e) {
      console.error(e);
      alert("Failed to parse CSV file.");
    }
  };

  const handleDemoLoad = () => {
    const mockContent = generateMockCsv();
    handleFileLoaded(mockContent);
  };

  return (
    <div className="antialiased min-h-screen flex flex-col bg-[#030303]">
      <div className="flex-grow">
        {view === ViewMode.UPLOAD && (
          <FileUploader 
              onFileLoaded={handleFileLoaded} 
              onDemoLoad={handleDemoLoad}
          />
        )}
        {view === ViewMode.DASHBOARD && (
          <Dashboard 
            data={userData} 
            onBack={() => setView(ViewMode.UPLOAD)} 
          />
        )}
      </div>
      <Footer />
    </div>
  );
};

export default App;