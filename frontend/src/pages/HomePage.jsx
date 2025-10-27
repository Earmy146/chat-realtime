import Sidebar from '../components/sidebar/Sidebar';
import ChatBox from '../components/chat/ChatBox';

const HomePage = () => {
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <ChatBox />
    </div>
  );
};

export default HomePage;