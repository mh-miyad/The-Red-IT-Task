import axios, { type AxiosResponse } from "axios";
import cors from "cors";
import { config } from "dotenv";
import express, {
  type Application,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import rateLimit from "express-rate-limit";

config();

// Type definitions
interface SWAPICharacterProperties {
  name: string;
  height: string;
  mass: string;
  hair_color: string;
  skin_color: string;
  eye_color: string;
  birth_year: string;
  gender: string;
  homeworld: string;
  films: string[];
  species: string[];
  vehicles: string[];
  starships: string[];
  created: string;
  edited: string;
  url: string;
}

interface SWAPICharacter {
  uid: string;
  name: string;
  url: string;
  properties: SWAPICharacterProperties;
}

interface SWAPIResponse<T> {
  message: string;
  result: T;
  results?: T[];
  total_records: number;
  total_pages?: number;
  previous?: string | null;
  next?: string | null;
}

interface CharacterWithDetails extends SWAPICharacter {
  homeworld: any;
  films: any[];
  species: any[];
  vehicles: any[];
  starships: any[];
}

interface CacheItem {
  data: any;
  timestamp: number;
}

interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message: string;
  page?: number;
  limit?: number;
}

interface CustomError extends Error {
  response?: {
    status: number;
  };
}

// Express app setup
const app: Application = express();
const PORT: number = parseInt(process.env.PORT || "3001");
const SWAPI_BASE_URL: string = "https://www.swapi.tech/api";

// Middleware
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs
  message: {
    error: "Too many requests from this IP, please try again later.",
    success: false,
  },
});

app.use("/api/", limiter);

// Logging middleware
app.use((req: Request, res: Response, next: NextFunction): void => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// Cache for storing fetched data temporarily
const cache = new Map<string, CacheItem>();
const CACHE_TTL: number = 5 * 60 * 1000; // 5 minutes

// Helper function to get cached data or fetch new
const getCachedData = async <T>(
  key: string,
  fetchFunction: () => Promise<T>
): Promise<T> => {
  const cached = cache.get(key);

  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data as T;
  }

  try {
    const data = await fetchFunction();
    cache.set(key, {
      data,
      timestamp: Date.now(),
    });
    return data;
  } catch (error) {
    throw error;
  }
};

// Helper function to fetch data from SWAPI
const fetchFromSWAPI = async <T = any>(endpoint: string): Promise<T> => {
  try {
    const response: AxiosResponse<T> = await axios.get(
      `${SWAPI_BASE_URL}${endpoint}`,
      {
        timeout: 10000,
        headers: {
          "User-Agent": "StarWars-Explorer-App/1.0",
        },
      }
    );
    return response.data;
  } catch (error: any) {
    console.error(`Error fetching from SWAPI ${endpoint}:`, error.message);
    throw new Error(
      `Failed to fetch data from Star Wars API: ${error.message}`
    );
  }
};

// Helper function to fetch related data (planets, films, species, etc.)
const fetchRelatedData = async (
  urls: string[],
  type: string
): Promise<any[]> => {
  if (!urls || urls.length === 0) return [];

  try {
    const promises = urls.map((url: string) => {
      const id = url.split("/").filter(Boolean).pop();
      return fetchFromSWAPI(`/${type}/${id}`);
    });

    const results = await Promise.allSettled(promises);
    return results
      .filter(
        (result): result is PromiseFulfilledResult<any> =>
          result.status === "fulfilled"
      )
      .map((result) => result.value.result?.properties || result.value.result);
  } catch (error) {
    console.error(`Error fetching related ${type} data:`, error);
    return [];
  }
};

// Routes

// Health check
app.get("/api/health", (req: Request, res: Response): void => {
  res.json({
    success: true,
    message: "Star Wars API Backend is running",
    timestamp: new Date().toISOString(),
    version: "1.0.0",
  });
});

// Get all characters with pagination
app.get(
  "/api/characters",
  async (req: Request, res: Response): Promise<void> => {
    try {
      const page: number = parseInt((req.query.page as string) || "1");
      const limit: number = parseInt((req.query.limit as string) || "10");

      const cacheKey: string = `characters_page_${page}_limit_${limit}`;

      const data = await getCachedData<SWAPIResponse<SWAPICharacter>>(
        cacheKey,
        async () => {
          return await fetchFromSWAPI<SWAPIResponse<SWAPICharacter>>(
            `/people?page=${page}&limit=${limit}`
          );
        }
      );

      // Format the response
      const formattedData = {
        results:
          data.results?.map((character) => ({
            uid: character.uid,
            name: character.name,
            url: character.url,
            properties: character.properties || {},
          })) || [],
        total_records: data.total_records,
        total_pages: data.total_pages,
        previous: data.previous,
        next: data.next,
      };

      res.json({
        success: true,
        data: formattedData,
        page: page,
        limit: limit,
        message: "Characters retrieved successfully",
      } as APIResponse);
    } catch (error: any) {
      console.error("Error in /api/characters:", error);
      res.status(500).json({
        success: false,
        error: "Failed to fetch characters",
        message: error.message,
      } as APIResponse);
    }
  }
);

// Get single character with detailed information
app.get(
  "/api/characters/:uid",
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { uid } = req.params;

      if (!uid || isNaN(Number(uid))) {
        res.status(400).json({
          success: false,
          error: "Invalid character ID",
          message: "Character ID must be a valid number",
        } as APIResponse);
        return;
      }

      const cacheKey: string = `character_${uid}`;

      const characterData = await getCachedData<CharacterWithDetails>(
        cacheKey,
        async () => {
          const data = await fetchFromSWAPI<SWAPIResponse<SWAPICharacter>>(
            `/people/${uid}`
          );

          // Fetch related data
          const character = data.result;
          const properties = character.properties;

          const [homeworld, films, species, vehicles, starships] =
            await Promise.all([
              // Homeworld
              properties.homeworld
                ? fetchFromSWAPI(
                    `/planets/${properties.homeworld
                      .split("/")
                      .filter(Boolean)
                      .pop()}`
                  )
                    .then((data: any) => data.result?.properties)
                    .catch(() => null)
                : null,

              // Films
              fetchRelatedData(properties.films, "films"),

              // Species
              fetchRelatedData(properties.species, "species"),

              // Vehicles
              fetchRelatedData(properties.vehicles, "vehicles"),

              // Starships
              fetchRelatedData(properties.starships, "starships"),
            ]);

          return {
            uid: character.uid,
            name: character.properties.name,
            url: character.url,
            properties: character.properties,
            homeworld,
            films: films.filter(Boolean),
            species: species.filter(Boolean),
            vehicles: vehicles.filter(Boolean),
            starships: starships.filter(Boolean),
          } as CharacterWithDetails;
        }
      );

      res.json({
        success: true,
        data: characterData,
        message: "Character details retrieved successfully",
      } as APIResponse<CharacterWithDetails>);
    } catch (error: any) {
      console.error(`Error in /api/characters/${req.params.uid}:`, error);

      const customError = error as CustomError;
      if (customError.response && customError.response.status === 404) {
        res.status(404).json({
          success: false,
          error: "Character not found",
          message: `Character with ID ${req.params.uid} does not exist`,
        } as APIResponse);
        return;
      }

      res.status(500).json({
        success: false,
        error: "Failed to fetch character details",
        message: error.message,
      } as APIResponse);
    }
  }
);

// Search characters by name
app.get(
  "/api/characters/search/:name",
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { name } = req.params;
      const page: number = parseInt((req.query.page as string) || "1");

      if (!name || name.trim().length < 2) {
        res.status(400).json({
          success: false,
          error: "Invalid search term",
          message: "Search term must be at least 2 characters long",
        } as APIResponse);
        return;
      }

      const cacheKey: string = `search_${name.toLowerCase()}_page_${page}`;

      const data = await getCachedData(cacheKey, async () => {
        // SWAPI doesn't have a direct search endpoint, so we'll fetch and filter
        const allCharacters = await fetchFromSWAPI<
          SWAPIResponse<SWAPICharacter>
        >(`/people?page=${page}&limit=82`);

        const filteredResults = (allCharacters.results || []).filter(
          (character) =>
            character.name.toLowerCase().includes(name.toLowerCase())
        );

        return {
          results: filteredResults,
          total_records: filteredResults.length,
          search_term: name,
        };
      });

      res.json({
        success: true,
        data: data,
        message: `Search completed for "${name}"`,
      } as APIResponse);
    } catch (error: any) {
      console.error(
        `Error in character search for "${req.params.name}":`,
        error
      );
      res.status(500).json({
        success: false,
        error: "Search failed",
        message: error.message,
      } as APIResponse);
    }
  }
);

// Get all planets
app.get("/api/planets", async (req: Request, res: Response): Promise<void> => {
  try {
    const page: number = parseInt((req.query.page as string) || "1");
    const cacheKey: string = `planets_page_${page}`;

    const data = await getCachedData(cacheKey, async () => {
      return await fetchFromSWAPI(`/planets?page=${page}&limit=10`);
    });

    res.json({
      success: true,
      data: data,
      message: "Planets retrieved successfully",
    } as APIResponse);
  } catch (error: any) {
    console.error("Error in /api/planets:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch planets",
      message: error.message,
    } as APIResponse);
  }
});

// Get all films
app.get("/api/films", async (req: Request, res: Response): Promise<void> => {
  try {
    const cacheKey: string = "all_films";

    const data = await getCachedData(cacheKey, async () => {
      return await fetchFromSWAPI("/films");
    });

    res.json({
      success: true,
      data: data,
      message: "Films retrieved successfully",
    } as APIResponse);
  } catch (error: any) {
    console.error("Error in /api/films:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch films",
      message: error.message,
    } as APIResponse);
  }
});

// Get all species
app.get("/api/species", async (req: Request, res: Response): Promise<void> => {
  try {
    const page: number = parseInt((req.query.page as string) || "1");
    const cacheKey: string = `species_page_${page}`;

    const data = await getCachedData(cacheKey, async () => {
      return await fetchFromSWAPI(`/species?page=${page}&limit=10`);
    });

    res.json({
      success: true,
      data: data,
      message: "Species retrieved successfully",
    } as APIResponse);
  } catch (error: any) {
    console.error("Error in /api/species:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch species",
      message: error.message,
    } as APIResponse);
  }
});

// Get statistics
app.get("/api/stats", async (req: Request, res: Response): Promise<void> => {
  try {
    const cacheKey: string = "api_stats";

    const stats = await getCachedData(cacheKey, async () => {
      const [people, planets, films, species, vehicles, starships] =
        await Promise.all([
          fetchFromSWAPI("/people").catch(() => ({ total_records: 0 })),
          fetchFromSWAPI("/planets").catch(() => ({ total_records: 0 })),
          fetchFromSWAPI("/films").catch(() => ({ total_records: 0 })),
          fetchFromSWAPI("/species").catch(() => ({ total_records: 0 })),
          fetchFromSWAPI("/vehicles").catch(() => ({ total_records: 0 })),
          fetchFromSWAPI("/starships").catch(() => ({ total_records: 0 })),
        ]);

      return {
        people: people.total_records,
        planets: planets.total_records,
        films: films.total_records,
        species: species.total_records,
        vehicles: vehicles.total_records,
        starships: starships.total_records,
      };
    });

    res.json({
      success: true,
      data: stats,
      message: "Statistics retrieved successfully",
    } as APIResponse);
  } catch (error: any) {
    console.error("Error in /api/stats:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch statistics",
      message: error.message,
    } as APIResponse);
  }
});

// Error handling middleware
app.use((err: Error, req: Request, res: Response, next: NextFunction): void => {
  console.error("Unhandled error:", err);
  res.status(500).json({
    success: false,
    error: "Internal server error",
    message: "Something went wrong on the server",
  } as APIResponse);
});

// app.use("*", (req: Request, res: Response): void => {
//   res.status(404).json({
//     success: false,
//     error: "Route not found",
//     message: `The endpoint ${req.originalUrl} does not exist`,
//   } as APIResponse);
// });

// Graceful shutdown
process.on("SIGINT", (): void => {
  console.log("Received SIGINT. Graceful shutdown...");
  process.exit(0);
});

process.on("SIGTERM", (): void => {
  console.log("Received SIGTERM. Graceful shutdown...");
  process.exit(0);
});

// Start server - Only if not in production (for serverless)
if (process.env.NODE_ENV !== "production") {
  app.listen(PORT, (): void => {
    console.log(`🚀 Star Wars API Server is running on port ${PORT}`);
    console.log(`📡 Health check: http://localhost:${PORT}/api/health`);
    console.log(
      `🌟 Characters endpoint: http://localhost:${PORT}/api/characters`
    );
    console.log(
      `🔍 Search endpoint: http://localhost:${PORT}/api/characters/search/:name`
    );
  });
}

export default app;
