/* eslint-disable @typescript-eslint/no-explicit-any */
import { Calendar, Eye, Film, Loader2, Search, Star, User } from "lucide-react";
import { useEffect, useState } from "react";

// Mock API service - replace with your backend URL
const API_BASE_URL = "http://localhost:3001/api";

const StarWarsApp = () => {
  const [characters, setCharacters] = useState([]);
  const [filteredCharacters, setFilteredCharacters] = useState([]);
  const [selectedCharacter, setSelectedCharacter] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [characterDetails, setCharacterDetails] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Fetch characters from API
  const fetchCharacters = async (page = 1) => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/characters?page=${page}`);
      const data = await response.json();

      if (data.success) {
        setCharacters(data.data.results);
        setFilteredCharacters(data.data.results);
        setTotalPages(data.data.total_pages);
        setCurrentPage(page);
      }
    } catch (error) {
      console.error("Error fetching characters:", error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch character details
  const fetchCharacterDetails = async (uid: number) => {
    try {
      const response = await fetch(`${API_BASE_URL}/characters/${uid}`);
      const data = await response.json();

      if (data.success) {
        setCharacterDetails((prev) => ({
          ...prev,
          [uid]: data.data,
        }));
      }
    } catch (error) {
      console.error("Error fetching character details:", error);
    }
  };

  useEffect(() => {
    fetchCharacters();
  }, []);

  // Search functionality
  useEffect(() => {
    if (searchTerm) {
      const filtered = characters.filter((character) =>
        character.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredCharacters(filtered);
    } else {
      setFilteredCharacters(characters);
    }
  }, [searchTerm, characters]);

  const handleCharacterClick = (character: any) => {
    setSelectedCharacter(character);
    if (!characterDetails[character.uid]) {
      fetchCharacterDetails(character.uid);
    }
  };

  const CharacterCard = ({ character }: { character: any }) => (
    <div
      className="bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer border border-gray-200 dark:border-gray-700 hover:border-blue-500 dark:hover:border-blue-400"
      onClick={() => handleCharacterClick(character)}
    >
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">
            {character.name}
          </h3>
          <Star className="w-5 h-5 text-yellow-500" />
        </div>

        <div className="space-y-3">
          <div className="flex items-center text-gray-600 dark:text-gray-300">
            <Eye className="w-4 h-4 mr-2" />
            <span className="capitalize">
              {character.properties?.eye_color || "Unknown"}
            </span>
          </div>

          <div className="flex items-center text-gray-600 dark:text-gray-300">
            <User className="w-4 h-4 mr-2" />
            <span>{character.properties?.height || "Unknown"} cm</span>
          </div>

          <div className="flex items-center text-gray-600 dark:text-gray-300">
            <Calendar className="w-4 h-4 mr-2" />
            <span>{character.properties?.birth_year || "Unknown"}</span>
          </div>
        </div>

        <button className="mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg transition-colors duration-200">
          View Details
        </button>
      </div>
    </div>
  );

  const CharacterDetails = ({ character }: { character: any }) => {
    const details = characterDetails[character.uid];

    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl p-8 max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
            {character.name}
          </h2>
          <button
            onClick={() => setSelectedCharacter(null)}
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            ✕
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
              Physical Attributes
            </h3>

            <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-gray-700">
              <span className="text-gray-600 dark:text-gray-300">Height:</span>
              <span className="font-medium text-gray-900 dark:text-white">
                {character.properties?.height || "Unknown"} cm
              </span>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-gray-700">
              <span className="text-gray-600 dark:text-gray-300">Mass:</span>
              <span className="font-medium text-gray-900 dark:text-white">
                {character.properties?.mass || "Unknown"} kg
              </span>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-gray-700">
              <span className="text-gray-600 dark:text-gray-300">
                Hair Color:
              </span>
              <span className="font-medium text-gray-900 dark:text-white capitalize">
                {character.properties?.hair_color || "Unknown"}
              </span>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-gray-700">
              <span className="text-gray-600 dark:text-gray-300">
                Eye Color:
              </span>
              <span className="font-medium text-gray-900 dark:text-white capitalize">
                {character.properties?.eye_color || "Unknown"}
              </span>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
              Background
            </h3>

            <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-gray-700">
              <span className="text-gray-600 dark:text-gray-300">
                Birth Year:
              </span>
              <span className="font-medium text-gray-900 dark:text-white">
                {character.properties?.birth_year || "Unknown"}
              </span>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-gray-700">
              <span className="text-gray-600 dark:text-gray-300">Gender:</span>
              <span className="font-medium text-gray-900 dark:text-white capitalize">
                {character.properties?.gender || "Unknown"}
              </span>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-gray-700">
              <span className="text-gray-600 dark:text-gray-300">Films:</span>
              <span className="font-medium text-gray-900 dark:text-white">
                {character.properties?.films?.length || 0}
              </span>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-gray-700">
              <span className="text-gray-600 dark:text-gray-300">
                Homeworld:
              </span>
              <span className="font-medium text-gray-900 dark:text-white">
                {details?.homeworld?.name || "Loading..."}
              </span>
            </div>
          </div>
        </div>

        {details?.films && details.films.length > 0 && (
          <div className="mt-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
              Featured Films
            </h3>
            <div className="grid gap-2">
              {details.films.map((film, index) => (
                <div
                  key={index}
                  className="flex items-center py-2 px-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                >
                  <Film className="w-4 h-4 mr-2 text-blue-600" />
                  <span className="text-gray-900 dark:text-white">
                    {film.title || `Film ${index + 1}`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const Pagination = () => (
    <div className="flex justify-center items-center space-x-4 mt-8">
      <button
        onClick={() => fetchCharacters(currentPage - 1)}
        disabled={currentPage === 1}
        className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:bg-gray-300 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors"
      >
        Previous
      </button>

      <span className="text-gray-600 dark:text-gray-300">
        Page {currentPage} of {totalPages}
      </span>

      <button
        onClick={() => fetchCharacters(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:bg-gray-300 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors"
      >
        Next
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-lg border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Star className="w-8 h-8 text-yellow-500" />
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                Star Wars Universe
              </h1>
            </div>

            <div className="relative max-w-md w-full">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search characters..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
              />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {selectedCharacter ? (
          <div className="animate-in fade-in duration-300">
            <CharacterDetails character={selectedCharacter} />
          </div>
        ) : (
          <>
            {/* Stats Bar */}
            <div className="mb-8 bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {filteredCharacters.length}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-300">
                      Characters Found
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {currentPage}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-300">
                      Current Page
                    </div>
                  </div>
                </div>

                {searchTerm && (
                  <div className="text-sm text-gray-600 dark:text-gray-300">
                    Searching for:{" "}
                    <span className="font-medium">"{searchTerm}"</span>
                  </div>
                )}
              </div>
            </div>

            {/* Character Grid */}
            {loading ? (
              <div className="flex justify-center items-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                <span className="ml-2 text-gray-600 dark:text-gray-300">
                  Loading characters...
                </span>
              </div>
            ) : filteredCharacters.length === 0 ? (
              <div className="text-center py-12">
                <User className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                <h3 className="text-xl font-medium text-gray-900 dark:text-white mb-2">
                  No characters found
                </h3>
                <p className="text-gray-600 dark:text-gray-300">
                  Try adjusting your search terms.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-in fade-in duration-500">
                  {filteredCharacters.map((character) => (
                    <CharacterCard key={character.uid} character={character} />
                  ))}
                </div>

                {!searchTerm && <Pagination />}
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default StarWarsApp;
