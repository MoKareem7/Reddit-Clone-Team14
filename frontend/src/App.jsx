
import MainLayout from "./shared/layout/MainLayout";

import HomeFeedPage from "./features/feed/pages/HomeFeedPage";

function App() {

    const demoCommunities = [
        { id: "1", name: "programming" },
        { id: "2", name: "webdev" },
        { id: "3", name: "gaming" }
    ];

    return (
        <MainLayout
            communities={demoCommunities}
            rightSidebar={
                <div>
                    <h3>About Reddit</h3>
                    <p>
                        Discover communities and discussions.
                    </p>
                </div>
            }
        >
          <HomeFeedPage />
        </MainLayout>
    );
}

export default App;
