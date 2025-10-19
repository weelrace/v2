declare module 'yt-search' {
  interface VideoResult {
    title: string;
    author: {
      name: string;
      url: string;
    };
    url: string;
    thumbnail: string;
    description: string;
    duration: {
      seconds: number;
      timestamp: string;
    };
    views: number;
    published: string;
  }

  interface SearchOptions {
    query: string;
    page?: number;
  }

  interface SearchResult {
    videos: VideoResult[];
    playlists: any[];
    channels: any[];
  }

  function yts(query: string | SearchOptions): Promise<SearchResult>;
  export = yts;
}