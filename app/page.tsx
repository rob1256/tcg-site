import { Query } from "@tcgdex/sdk";

import tcgdex from "./lib/tcgdex/sdk";
import CardOverview from "./components/CardOverview";

const getPage = async (page: number, itemsPerPage: number = 50) => {
  const query = Query.create().paginate(page, itemsPerPage).sort("name", "ASC");

  return tcgdex.card.list(query);
};

const Home = async () => {
  const page1 = await getPage(1);
  const cards = await Promise.all(page1.map((card) => card.getCard()));

  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold mb-6">Cards</h1>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {cards.map(
          (card) => card && <CardOverview key={card.id} cardDetails={card} />,
        )}
      </div>
    </main>
  );
};

export default Home;
