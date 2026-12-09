export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      article_categories: {
        Row: {
          created_at: string;
          display_order: number;
          id: string;
          is_active: boolean;
          name: string;
          slug: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          display_order?: number;
          id?: string;
          is_active?: boolean;
          name: string;
          slug: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          display_order?: number;
          id?: string;
          is_active?: boolean;
          name?: string;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      articles: {
        Row: {
          author_profile_id: string | null;
          body: NonNullable<Json>;
          category_id: string;
          cover_media_id: string | null;
          created_at: string;
          excerpt: string;
          id: string;
          match_id: string | null;
          meta_description: string | null;
          meta_title: string | null;
          publication_status: Database["public"]["Enums"]["publication_status"];
          published_at: string | null;
          slug: string;
          team_id: string | null;
          title: string;
          updated_at: string;
        };
        Insert: {
          author_profile_id?: string | null;
          body: NonNullable<Json>;
          category_id: string;
          cover_media_id?: string | null;
          created_at?: string;
          excerpt: string;
          id?: string;
          match_id?: string | null;
          meta_description?: string | null;
          meta_title?: string | null;
          publication_status?: Database["public"]["Enums"]["publication_status"];
          published_at?: string | null;
          slug: string;
          team_id?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          author_profile_id?: string | null;
          body?: NonNullable<Json>;
          category_id?: string;
          cover_media_id?: string | null;
          created_at?: string;
          excerpt?: string;
          id?: string;
          match_id?: string | null;
          meta_description?: string | null;
          meta_title?: string | null;
          publication_status?: Database["public"]["Enums"]["publication_status"];
          published_at?: string | null;
          slug?: string;
          team_id?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "articles_author_profile_id_fkey";
            columns: ["author_profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "articles_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "article_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "articles_cover_media_id_fkey";
            columns: ["cover_media_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "articles_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "matches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "articles_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_log: {
        Row: {
          action: string;
          actor_profile_id: string | null;
          created_at: string;
          id: number;
          metadata: NonNullable<Json>;
          resource_id: string | null;
          resource_type: string;
        };
        Insert: {
          action: string;
          actor_profile_id?: string | null;
          created_at?: string;
          id?: never;
          metadata?: NonNullable<Json>;
          resource_id?: string | null;
          resource_type: string;
        };
        Update: {
          action?: string;
          actor_profile_id?: string | null;
          created_at?: string;
          id?: never;
          metadata?: NonNullable<Json>;
          resource_id?: string | null;
          resource_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "audit_log_actor_profile_id_fkey";
            columns: ["actor_profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      capabilities: {
        Row: {
          created_at: string;
          description: string;
          id: string;
          key: string;
        };
        Insert: {
          created_at?: string;
          description: string;
          id?: string;
          key: string;
        };
        Update: {
          created_at?: string;
          description?: string;
          id?: string;
          key?: string;
        };
        Relationships: [];
      };
      club_pages: {
        Row: {
          body: NonNullable<Json>;
          created_at: string;
          id: string;
          meta_description: string | null;
          meta_title: string | null;
          page_key: string;
          publication_status: Database["public"]["Enums"]["publication_status"];
          published_at: string | null;
          slug: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          body?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          meta_description?: string | null;
          meta_title?: string | null;
          page_key: string;
          publication_status?: Database["public"]["Enums"]["publication_status"];
          published_at?: string | null;
          slug: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          body?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          meta_description?: string | null;
          meta_title?: string | null;
          page_key?: string;
          publication_status?: Database["public"]["Enums"]["publication_status"];
          published_at?: string | null;
          slug?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      competition_editions: {
        Row: {
          competition_id: string;
          created_at: string;
          display_name: string;
          external_id: string | null;
          external_url: string | null;
          id: string;
          season_id: string;
          status: Database["public"]["Enums"]["record_status"];
          updated_at: string;
        };
        Insert: {
          competition_id: string;
          created_at?: string;
          display_name: string;
          external_id?: string | null;
          external_url?: string | null;
          id?: string;
          season_id: string;
          status?: Database["public"]["Enums"]["record_status"];
          updated_at?: string;
        };
        Update: {
          competition_id?: string;
          created_at?: string;
          display_name?: string;
          external_id?: string | null;
          external_url?: string | null;
          id?: string;
          season_id?: string;
          status?: Database["public"]["Enums"]["record_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "competition_editions_competition_id_fkey";
            columns: ["competition_id"];
            isOneToOne: false;
            referencedRelation: "competitions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "competition_editions_season_id_fkey";
            columns: ["season_id"];
            isOneToOne: false;
            referencedRelation: "seasons";
            referencedColumns: ["id"];
          },
        ];
      };
      competition_team_entries: {
        Row: {
          competition_edition_id: string;
          created_at: string;
          id: string;
          season_id: string;
          team_season_id: string;
        };
        Insert: {
          competition_edition_id: string;
          created_at?: string;
          id?: string;
          season_id?: string;
          team_season_id: string;
        };
        Update: {
          competition_edition_id?: string;
          created_at?: string;
          id?: string;
          season_id?: string;
          team_season_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "competition_team_entries_competition_edition_id_fkey";
            columns: ["competition_edition_id"];
            isOneToOne: false;
            referencedRelation: "competition_editions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "competition_team_entries_edition_season_fkey";
            columns: ["competition_edition_id", "season_id"];
            isOneToOne: false;
            referencedRelation: "competition_editions";
            referencedColumns: ["id", "season_id"];
          },
          {
            foreignKeyName: "competition_team_entries_team_season_id_fkey";
            columns: ["team_season_id"];
            isOneToOne: false;
            referencedRelation: "team_seasons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "competition_team_entries_team_season_fkey";
            columns: ["team_season_id", "season_id"];
            isOneToOne: false;
            referencedRelation: "team_seasons";
            referencedColumns: ["id", "season_id"];
          },
        ];
      };
      competitions: {
        Row: {
          category: string | null;
          created_at: string;
          id: string;
          name: string;
          organizer: string | null;
          slug: string;
          status: Database["public"]["Enums"]["record_status"];
          updated_at: string;
        };
        Insert: {
          category?: string | null;
          created_at?: string;
          id?: string;
          name: string;
          organizer?: string | null;
          slug: string;
          status?: Database["public"]["Enums"]["record_status"];
          updated_at?: string;
        };
        Update: {
          category?: string | null;
          created_at?: string;
          id?: string;
          name?: string;
          organizer?: string | null;
          slug?: string;
          status?: Database["public"]["Enums"]["record_status"];
          updated_at?: string;
        };
        Relationships: [];
      };
      data_import_batches: {
        Row: {
          created_at: string;
          id: string;
          imported_at: string;
          imported_by: string | null;
          independently_verified: boolean;
          live_synchronized: boolean;
          provenance: string;
          review_status: string;
          source_captured_at_local: string | null;
          source_file_name: string;
          source_key: string;
          source_sha256: string | null;
          source_timezone: string | null;
        };
        Insert: {
          created_at?: string;
          id?: string;
          imported_at?: string;
          imported_by?: string | null;
          independently_verified?: boolean;
          live_synchronized?: boolean;
          provenance: string;
          review_status: string;
          source_captured_at_local?: string | null;
          source_file_name: string;
          source_key: string;
          source_sha256?: string | null;
          source_timezone?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          imported_at?: string;
          imported_by?: string | null;
          independently_verified?: boolean;
          live_synchronized?: boolean;
          provenance?: string;
          review_status?: string;
          source_captured_at_local?: string | null;
          source_file_name?: string;
          source_key?: string;
          source_sha256?: string | null;
          source_timezone?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "data_import_batches_imported_by_fkey";
            columns: ["imported_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      events: {
        Row: {
          created_at: string;
          description: string | null;
          ends_at: string | null;
          id: string;
          image_media_id: string | null;
          publication_status: Database["public"]["Enums"]["publication_status"];
          published_at: string | null;
          slug: string;
          starts_at: string;
          team_id: string | null;
          title: string;
          updated_at: string;
          venue_id: string | null;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          ends_at?: string | null;
          id?: string;
          image_media_id?: string | null;
          publication_status?: Database["public"]["Enums"]["publication_status"];
          published_at?: string | null;
          slug: string;
          starts_at: string;
          team_id?: string | null;
          title: string;
          updated_at?: string;
          venue_id?: string | null;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          ends_at?: string | null;
          id?: string;
          image_media_id?: string | null;
          publication_status?: Database["public"]["Enums"]["publication_status"];
          published_at?: string | null;
          slug?: string;
          starts_at?: string;
          team_id?: string | null;
          title?: string;
          updated_at?: string;
          venue_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "events_image_media_id_fkey";
            columns: ["image_media_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "events_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "events_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
        ];
      };
      admin_external_workflows: {
        Row: {
          created_at: string;
          created_by: string;
          entity_id: string | null;
          id: string;
          operation_type:
            "auth_invite" | "auth_activate" | "auth_deactivate" | "media_upload" | "media_publish";
          state: "started" | "completed" | "compensated" | "failed";
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          created_by?: string;
          entity_id?: string | null;
          id?: string;
          operation_type:
            "auth_invite" | "auth_activate" | "auth_deactivate" | "media_upload" | "media_publish";
          state?: "started" | "completed" | "compensated" | "failed";
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          entity_id?: string | null;
          id?: string;
          operation_type?:
            "auth_invite" | "auth_activate" | "auth_deactivate" | "media_upload" | "media_publish";
          state?: "started" | "completed" | "compensated" | "failed";
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "admin_external_workflows_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      galleries: {
        Row: {
          cover_media_id: string | null;
          created_at: string;
          description: string | null;
          id: string;
          match_id: string | null;
          publication_status: Database["public"]["Enums"]["publication_status"];
          published_at: string | null;
          slug: string;
          team_id: string | null;
          title: string;
          updated_at: string;
        };
        Insert: {
          cover_media_id?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          match_id?: string | null;
          publication_status?: Database["public"]["Enums"]["publication_status"];
          published_at?: string | null;
          slug: string;
          team_id?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          cover_media_id?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          match_id?: string | null;
          publication_status?: Database["public"]["Enums"]["publication_status"];
          published_at?: string | null;
          slug?: string;
          team_id?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "galleries_cover_media_id_fkey";
            columns: ["cover_media_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "galleries_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "matches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "galleries_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      gallery_media: {
        Row: {
          alt_text: string | null;
          created_at: string;
          display_order: number;
          gallery_id: string;
          media_id: string;
        };
        Insert: {
          alt_text?: string | null;
          created_at?: string;
          display_order: number;
          gallery_id: string;
          media_id: string;
        };
        Update: {
          alt_text?: string | null;
          created_at?: string;
          display_order?: number;
          gallery_id?: string;
          media_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gallery_media_gallery_id_fkey";
            columns: ["gallery_id"];
            isOneToOne: false;
            referencedRelation: "galleries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "gallery_media_media_id_fkey";
            columns: ["media_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
        ];
      };
      matches: {
        Row: {
          away_score: number | null;
          club_side: Database["public"]["Enums"]["club_side"];
          competition_edition_id: string;
          competition_name_snapshot: string;
          created_at: string;
          external_id: string | null;
          halftime_away_score: number | null;
          halftime_home_score: number | null;
          home_score: number | null;
          id: string;
          import_batch_id: string | null;
          is_archived: boolean;
          is_public: boolean;
          kickoff_at: string;
          opponent_id: string;
          opponent_name_snapshot: string;
          public_note: string | null;
          season_id: string;
          season_name_snapshot: string;
          slug: string;
          status: Database["public"]["Enums"]["match_status"];
          team_name_snapshot: string;
          team_season_id: string;
          updated_at: string;
          venue_id: string | null;
        };
        Insert: {
          away_score?: number | null;
          club_side: Database["public"]["Enums"]["club_side"];
          competition_edition_id: string;
          competition_name_snapshot: string;
          created_at?: string;
          external_id?: string | null;
          halftime_away_score?: number | null;
          halftime_home_score?: number | null;
          home_score?: number | null;
          id?: string;
          import_batch_id?: string | null;
          is_archived?: boolean;
          is_public?: boolean;
          kickoff_at: string;
          opponent_id: string;
          opponent_name_snapshot: string;
          public_note?: string | null;
          season_id?: string;
          season_name_snapshot: string;
          slug: string;
          status?: Database["public"]["Enums"]["match_status"];
          team_name_snapshot: string;
          team_season_id: string;
          updated_at?: string;
          venue_id?: string | null;
        };
        Update: {
          away_score?: number | null;
          club_side?: Database["public"]["Enums"]["club_side"];
          competition_edition_id?: string;
          competition_name_snapshot?: string;
          created_at?: string;
          external_id?: string | null;
          halftime_away_score?: number | null;
          halftime_home_score?: number | null;
          home_score?: number | null;
          id?: string;
          import_batch_id?: string | null;
          is_archived?: boolean;
          is_public?: boolean;
          kickoff_at?: string;
          opponent_id?: string;
          opponent_name_snapshot?: string;
          public_note?: string | null;
          season_id?: string;
          season_name_snapshot?: string;
          slug?: string;
          status?: Database["public"]["Enums"]["match_status"];
          team_name_snapshot?: string;
          team_season_id?: string;
          updated_at?: string;
          venue_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "matches_competition_edition_id_fkey";
            columns: ["competition_edition_id"];
            isOneToOne: false;
            referencedRelation: "competition_editions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "matches_competition_season_fkey";
            columns: ["competition_edition_id", "season_id"];
            isOneToOne: false;
            referencedRelation: "competition_editions";
            referencedColumns: ["id", "season_id"];
          },
          {
            foreignKeyName: "matches_competition_participant_fkey";
            columns: ["competition_edition_id", "team_season_id", "season_id"];
            isOneToOne: false;
            referencedRelation: "competition_team_entries";
            referencedColumns: ["competition_edition_id", "team_season_id", "season_id"];
          },
          {
            foreignKeyName: "matches_import_batch_id_fkey";
            columns: ["import_batch_id"];
            isOneToOne: false;
            referencedRelation: "data_import_batches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "matches_opponent_id_fkey";
            columns: ["opponent_id"];
            isOneToOne: false;
            referencedRelation: "opponents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "matches_team_season_id_fkey";
            columns: ["team_season_id"];
            isOneToOne: false;
            referencedRelation: "team_seasons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "matches_team_season_fkey";
            columns: ["team_season_id", "season_id"];
            isOneToOne: false;
            referencedRelation: "team_seasons";
            referencedColumns: ["id", "season_id"];
          },
          {
            foreignKeyName: "matches_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
        ];
      };
      media_assets: {
        Row: {
          alt_text: string | null;
          bucket_id: string;
          created_at: string;
          height: number | null;
          id: string;
          mime_type: string;
          object_path: string;
          original_filename: string;
          original_mime_type: string | null;
          original_object_path: string | null;
          rights_holder: string | null;
          rights_status: "unknown" | "approved" | "rejected";
          size_bytes: number;
          source_note: string | null;
          status: Database["public"]["Enums"]["record_status"];
          updated_at: string;
          uploaded_by: string | null;
          usage_target:
            | "homepage_hero_desktop"
            | "homepage_hero_mobile"
            | "player_photo"
            | "partner_logo"
            | null;
          width: number | null;
        };
        Insert: {
          alt_text?: string | null;
          bucket_id: string;
          created_at?: string;
          height?: number | null;
          id?: string;
          mime_type: string;
          object_path: string;
          original_filename: string;
          original_mime_type?: string | null;
          original_object_path?: string | null;
          rights_holder?: string | null;
          rights_status?: "unknown" | "approved" | "rejected";
          size_bytes: number;
          source_note?: string | null;
          status?: Database["public"]["Enums"]["record_status"];
          updated_at?: string;
          uploaded_by?: string | null;
          usage_target?:
            | "homepage_hero_desktop"
            | "homepage_hero_mobile"
            | "player_photo"
            | "partner_logo"
            | null;
          width?: number | null;
        };
        Update: {
          alt_text?: string | null;
          bucket_id?: string;
          created_at?: string;
          height?: number | null;
          id?: string;
          mime_type?: string;
          object_path?: string;
          original_filename?: string;
          original_mime_type?: string | null;
          original_object_path?: string | null;
          rights_holder?: string | null;
          rights_status?: "unknown" | "approved" | "rejected";
          size_bytes?: number;
          source_note?: string | null;
          status?: Database["public"]["Enums"]["record_status"];
          updated_at?: string;
          uploaded_by?: string | null;
          usage_target?:
            | "homepage_hero_desktop"
            | "homepage_hero_mobile"
            | "player_photo"
            | "partner_logo"
            | null;
          width?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "media_assets_uploaded_by_fkey";
            columns: ["uploaded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      opponents: {
        Row: {
          created_at: string;
          crest_media_id: string | null;
          id: string;
          name: string;
          normalized_name: string;
          status: Database["public"]["Enums"]["record_status"];
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          crest_media_id?: string | null;
          id?: string;
          name: string;
          normalized_name: string;
          status?: Database["public"]["Enums"]["record_status"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          crest_media_id?: string | null;
          id?: string;
          name?: string;
          normalized_name?: string;
          status?: Database["public"]["Enums"]["record_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "opponents_crest_media_id_fkey";
            columns: ["crest_media_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
        ];
      };
      partner_tiers: {
        Row: {
          created_at: string;
          display_order: number;
          id: string;
          is_active: boolean;
          name: string;
          slug: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          display_order?: number;
          id?: string;
          is_active?: boolean;
          name: string;
          slug: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          display_order?: number;
          id?: string;
          is_active?: boolean;
          name?: string;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      partners: {
        Row: {
          created_at: string;
          description: string | null;
          display_order: number;
          id: string;
          import_batch_id: string | null;
          is_active: boolean;
          logo_media_id: string | null;
          name: string;
          partner_tier_id: string;
          slug: string;
          updated_at: string;
          website_url: string | null;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          display_order?: number;
          id?: string;
          import_batch_id?: string | null;
          is_active?: boolean;
          logo_media_id?: string | null;
          name: string;
          partner_tier_id: string;
          slug: string;
          updated_at?: string;
          website_url?: string | null;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          display_order?: number;
          id?: string;
          import_batch_id?: string | null;
          is_active?: boolean;
          logo_media_id?: string | null;
          name?: string;
          partner_tier_id?: string;
          slug?: string;
          updated_at?: string;
          website_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "partners_import_batch_id_fkey";
            columns: ["import_batch_id"];
            isOneToOne: false;
            referencedRelation: "data_import_batches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "partners_logo_media_id_fkey";
            columns: ["logo_media_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "partners_partner_tier_id_fkey";
            columns: ["partner_tier_id"];
            isOneToOne: false;
            referencedRelation: "partner_tiers";
            referencedColumns: ["id"];
          },
        ];
      };
      player_team_memberships: {
        Row: {
          created_at: string;
          display_order: number;
          ends_on: string | null;
          id: string;
          import_batch_id: string | null;
          is_captain: boolean;
          jersey_number: number | null;
          player_id: string;
          position: Database["public"]["Enums"]["player_position"];
          starts_on: string | null;
          status: Database["public"]["Enums"]["record_status"];
          team_season_id: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          display_order?: number;
          ends_on?: string | null;
          id?: string;
          import_batch_id?: string | null;
          is_captain?: boolean;
          jersey_number?: number | null;
          player_id: string;
          position: Database["public"]["Enums"]["player_position"];
          starts_on?: string | null;
          status?: Database["public"]["Enums"]["record_status"];
          team_season_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          display_order?: number;
          ends_on?: string | null;
          id?: string;
          import_batch_id?: string | null;
          is_captain?: boolean;
          jersey_number?: number | null;
          player_id?: string;
          position?: Database["public"]["Enums"]["player_position"];
          starts_on?: string | null;
          status?: Database["public"]["Enums"]["record_status"];
          team_season_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "player_team_memberships_import_batch_id_fkey";
            columns: ["import_batch_id"];
            isOneToOne: false;
            referencedRelation: "data_import_batches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "player_team_memberships_player_id_fkey";
            columns: ["player_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "player_team_memberships_team_season_id_fkey";
            columns: ["team_season_id"];
            isOneToOne: false;
            referencedRelation: "team_seasons";
            referencedColumns: ["id"];
          },
        ];
      };
      players: {
        Row: {
          bio: string | null;
          created_at: string;
          display_name: string;
          first_name: string;
          id: string;
          last_name: string;
          photo_media_id: string | null;
          publication_status: Database["public"]["Enums"]["publication_status"];
          slug: string;
          updated_at: string;
        };
        Insert: {
          bio?: string | null;
          created_at?: string;
          display_name: string;
          first_name: string;
          id?: string;
          last_name: string;
          photo_media_id?: string | null;
          publication_status?: Database["public"]["Enums"]["publication_status"];
          slug: string;
          updated_at?: string;
        };
        Update: {
          bio?: string | null;
          created_at?: string;
          display_name?: string;
          first_name?: string;
          id?: string;
          last_name?: string;
          photo_media_id?: string | null;
          publication_status?: Database["public"]["Enums"]["publication_status"];
          slug?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "players_photo_media_id_fkey";
            columns: ["photo_media_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string;
          id: string;
          is_active: boolean;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          display_name: string;
          id: string;
          is_active?: boolean;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          display_name?: string;
          id?: string;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      redirects: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          source_path: string;
          status_code: number;
          target_path: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          source_path: string;
          status_code?: number;
          target_path: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          source_path?: string;
          status_code?: number;
          target_path?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      role_capabilities: {
        Row: {
          capability_id: string;
          created_at: string;
          role_id: string;
        };
        Insert: {
          capability_id: string;
          created_at?: string;
          role_id: string;
        };
        Update: {
          capability_id?: string;
          created_at?: string;
          role_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "role_capabilities_capability_id_fkey";
            columns: ["capability_id"];
            isOneToOne: false;
            referencedRelation: "capabilities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "role_capabilities_role_id_fkey";
            columns: ["role_id"];
            isOneToOne: false;
            referencedRelation: "roles";
            referencedColumns: ["id"];
          },
        ];
      };
      roles: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          key: string;
          name_cs: string;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          key: string;
          name_cs: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          key?: string;
          name_cs?: string;
        };
        Relationships: [];
      };
      seasons: {
        Row: {
          created_at: string;
          ends_on: string;
          id: string;
          is_current: boolean;
          name: string;
          slug: string;
          starts_on: string;
          status: Database["public"]["Enums"]["record_status"];
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          ends_on: string;
          id?: string;
          is_current?: boolean;
          name: string;
          slug: string;
          starts_on: string;
          status?: Database["public"]["Enums"]["record_status"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          ends_on?: string;
          id?: string;
          is_current?: boolean;
          name?: string;
          slug?: string;
          starts_on?: string;
          status?: Database["public"]["Enums"]["record_status"];
          updated_at?: string;
        };
        Relationships: [];
      };
      site_settings: {
        Row: {
          contact: NonNullable<Json>;
          created_at: string;
          default_meta_description: string;
          default_meta_title: string;
          favicon_media_id: string | null;
          featured_article_id: string | null;
          featured_gallery_id: string | null;
          founded_year: number | null;
          official_name: string;
          singleton: boolean;
          social_links: NonNullable<Json>;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          contact?: NonNullable<Json>;
          created_at?: string;
          default_meta_description: string;
          default_meta_title: string;
          favicon_media_id?: string | null;
          featured_article_id?: string | null;
          featured_gallery_id?: string | null;
          founded_year?: number | null;
          official_name: string;
          singleton?: boolean;
          social_links?: NonNullable<Json>;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          contact?: NonNullable<Json>;
          created_at?: string;
          default_meta_description?: string;
          default_meta_title?: string;
          favicon_media_id?: string | null;
          featured_article_id?: string | null;
          featured_gallery_id?: string | null;
          founded_year?: number | null;
          official_name?: string;
          singleton?: boolean;
          social_links?: NonNullable<Json>;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "site_settings_favicon_media_id_fkey";
            columns: ["favicon_media_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "site_settings_featured_article_id_fkey";
            columns: ["featured_article_id"];
            isOneToOne: false;
            referencedRelation: "articles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "site_settings_featured_gallery_id_fkey";
            columns: ["featured_gallery_id"];
            isOneToOne: false;
            referencedRelation: "galleries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "site_settings_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      homepage_versions: {
        Row: {
          cta_href: "/klub" | "/zapasy" | "/kontakt" | "/tym/a-tym";
          cta_label: string;
          created_at: string;
          created_by: string;
          desktop_media_id: string | null;
          eyebrow: string;
          id: string;
          lead: string;
          mobile_media_id: string | null;
          published_at: string | null;
          restored_from_id: string | null;
          title: string;
          version_number: number;
          version_status: "draft" | "published" | "archived";
        };
        Insert: {
          cta_href?: "/klub" | "/zapasy" | "/kontakt" | "/tym/a-tym";
          cta_label?: string;
          created_at?: string;
          created_by?: string;
          desktop_media_id?: string | null;
          eyebrow?: string;
          id?: string;
          lead?: string;
          mobile_media_id?: string | null;
          published_at?: string | null;
          restored_from_id?: string | null;
          title?: string;
          version_status?: "draft" | "published" | "archived";
        };
        Update: {
          cta_href?: "/klub" | "/zapasy" | "/kontakt" | "/tym/a-tym";
          cta_label?: string;
          created_at?: string;
          created_by?: string;
          desktop_media_id?: string | null;
          eyebrow?: string;
          id?: string;
          lead?: string;
          mobile_media_id?: string | null;
          published_at?: string | null;
          restored_from_id?: string | null;
          title?: string;
          version_status?: "draft" | "published" | "archived";
        };
        Relationships: [
          {
            foreignKeyName: "homepage_versions_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "homepage_versions_desktop_media_id_fkey";
            columns: ["desktop_media_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "homepage_versions_mobile_media_id_fkey";
            columns: ["mobile_media_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "homepage_versions_restored_from_id_fkey";
            columns: ["restored_from_id"];
            isOneToOne: false;
            referencedRelation: "homepage_versions";
            referencedColumns: ["id"];
          },
        ];
      };
      staff_members: {
        Row: {
          bio: string | null;
          created_at: string;
          display_name: string;
          id: string;
          photo_media_id: string | null;
          publication_status: Database["public"]["Enums"]["publication_status"];
          slug: string | null;
          updated_at: string;
        };
        Insert: {
          bio?: string | null;
          created_at?: string;
          display_name: string;
          id?: string;
          photo_media_id?: string | null;
          publication_status?: Database["public"]["Enums"]["publication_status"];
          slug?: string | null;
          updated_at?: string;
        };
        Update: {
          bio?: string | null;
          created_at?: string;
          display_name?: string;
          id?: string;
          photo_media_id?: string | null;
          publication_status?: Database["public"]["Enums"]["publication_status"];
          slug?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "staff_members_photo_media_id_fkey";
            columns: ["photo_media_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
        ];
      };
      standing_entries: {
        Row: {
          competition_edition_id: string;
          created_at: string;
          drawn: number;
          goal_difference: number | null;
          goals_against: number;
          goals_for: number;
          id: string;
          is_public: boolean;
          lost: number;
          opponent_id: string | null;
          played: number;
          points: number;
          position: number;
          season_id: string;
          snapshot_id: string;
          is_archived: boolean;
          team_season_id: string | null;
          updated_at: string;
          won: number;
        };
        Insert: {
          competition_edition_id: string;
          created_at?: string;
          drawn?: number;
          goal_difference?: never;
          goals_against?: number;
          goals_for?: number;
          id?: string;
          is_public?: boolean;
          lost?: number;
          opponent_id?: string | null;
          played?: number;
          points?: number;
          position: number;
          season_id?: string;
          snapshot_id: string;
          is_archived?: boolean;
          team_season_id?: string | null;
          updated_at?: string;
          won?: number;
        };
        Update: {
          competition_edition_id?: string;
          created_at?: string;
          drawn?: number;
          goal_difference?: never;
          goals_against?: number;
          goals_for?: number;
          id?: string;
          is_public?: boolean;
          lost?: number;
          opponent_id?: string | null;
          played?: number;
          points?: number;
          position?: number;
          season_id?: string;
          snapshot_id?: string;
          is_archived?: boolean;
          team_season_id?: string | null;
          updated_at?: string;
          won?: number;
        };
        Relationships: [
          {
            foreignKeyName: "standing_entries_competition_edition_id_fkey";
            columns: ["competition_edition_id"];
            isOneToOne: false;
            referencedRelation: "competition_editions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "standing_entries_edition_season_fkey";
            columns: ["competition_edition_id", "season_id"];
            isOneToOne: false;
            referencedRelation: "competition_editions";
            referencedColumns: ["id", "season_id"];
          },
          {
            foreignKeyName: "standing_entries_competition_participant_fkey";
            columns: ["competition_edition_id", "team_season_id", "season_id"];
            isOneToOne: false;
            referencedRelation: "competition_team_entries";
            referencedColumns: ["competition_edition_id", "team_season_id", "season_id"];
          },
          {
            foreignKeyName: "standing_entries_opponent_id_fkey";
            columns: ["opponent_id"];
            isOneToOne: false;
            referencedRelation: "opponents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "standing_entries_snapshot_edition_fkey";
            columns: ["snapshot_id", "competition_edition_id"];
            isOneToOne: false;
            referencedRelation: "standing_snapshots";
            referencedColumns: ["id", "competition_edition_id"];
          },
          {
            foreignKeyName: "standing_entries_team_season_id_fkey";
            columns: ["team_season_id"];
            isOneToOne: false;
            referencedRelation: "team_seasons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "standing_entries_team_season_fkey";
            columns: ["team_season_id", "season_id"];
            isOneToOne: false;
            referencedRelation: "team_seasons";
            referencedColumns: ["id", "season_id"];
          },
        ];
      };
      standing_participant_crosswalk: {
        Row: {
          competition_edition_id: string;
          created_at: string;
          decision_note: string;
          id: string;
          match_method: string;
          normalized_source_name: string;
          opponent_id: string | null;
          season_id: string;
          source_name: string;
          team_season_id: string | null;
          updated_at: string;
        };
        Insert: {
          competition_edition_id: string;
          created_at?: string;
          decision_note: string;
          id?: string;
          match_method: string;
          normalized_source_name: string;
          opponent_id?: string | null;
          season_id?: string;
          source_name: string;
          team_season_id?: string | null;
          updated_at?: string;
        };
        Update: {
          competition_edition_id?: string;
          created_at?: string;
          decision_note?: string;
          id?: string;
          match_method?: string;
          normalized_source_name?: string;
          opponent_id?: string | null;
          season_id?: string;
          source_name?: string;
          team_season_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "standing_participant_crosswalk_competition_edition_id_fkey";
            columns: ["competition_edition_id"];
            isOneToOne: false;
            referencedRelation: "competition_editions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "standing_crosswalk_edition_season_fkey";
            columns: ["competition_edition_id", "season_id"];
            isOneToOne: false;
            referencedRelation: "competition_editions";
            referencedColumns: ["id", "season_id"];
          },
          {
            foreignKeyName: "standing_crosswalk_competition_participant_fkey";
            columns: ["competition_edition_id", "team_season_id", "season_id"];
            isOneToOne: false;
            referencedRelation: "competition_team_entries";
            referencedColumns: ["competition_edition_id", "team_season_id", "season_id"];
          },
          {
            foreignKeyName: "standing_participant_crosswalk_opponent_id_fkey";
            columns: ["opponent_id"];
            isOneToOne: false;
            referencedRelation: "opponents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "standing_participant_crosswalk_team_season_id_fkey";
            columns: ["team_season_id"];
            isOneToOne: false;
            referencedRelation: "team_seasons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "standing_crosswalk_team_season_fkey";
            columns: ["team_season_id", "season_id"];
            isOneToOne: false;
            referencedRelation: "team_seasons";
            referencedColumns: ["id", "season_id"];
          },
        ];
      };
      standing_snapshots: {
        Row: {
          competition_edition_id: string;
          contract_version: number;
          created_at: string;
          id: string;
          import_batch_id: string;
          is_archived: boolean;
          is_published: boolean;
          updated_at: string;
        };
        Insert: {
          competition_edition_id: string;
          contract_version?: number;
          created_at?: string;
          id?: string;
          import_batch_id: string;
          is_archived?: boolean;
          is_published?: boolean;
          updated_at?: string;
        };
        Update: {
          competition_edition_id?: string;
          contract_version?: number;
          created_at?: string;
          id?: string;
          import_batch_id?: string;
          is_archived?: boolean;
          is_published?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "standing_snapshots_competition_edition_id_fkey";
            columns: ["competition_edition_id"];
            isOneToOne: false;
            referencedRelation: "competition_editions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "standing_snapshots_import_batch_id_fkey";
            columns: ["import_batch_id"];
            isOneToOne: false;
            referencedRelation: "data_import_batches";
            referencedColumns: ["id"];
          },
        ];
      };
      team_seasons: {
        Row: {
          created_at: string;
          description: string | null;
          display_order: number;
          id: string;
          image_media_id: string | null;
          is_active: boolean;
          name_override: string | null;
          season_id: string;
          team_id: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          display_order?: number;
          id?: string;
          image_media_id?: string | null;
          is_active?: boolean;
          name_override?: string | null;
          season_id: string;
          team_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          display_order?: number;
          id?: string;
          image_media_id?: string | null;
          is_active?: boolean;
          name_override?: string | null;
          season_id?: string;
          team_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "team_seasons_image_media_id_fkey";
            columns: ["image_media_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "team_seasons_season_id_fkey";
            columns: ["season_id"];
            isOneToOne: false;
            referencedRelation: "seasons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "team_seasons_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      team_staff_memberships: {
        Row: {
          created_at: string;
          display_order: number;
          ends_on: string | null;
          id: string;
          role_key: string;
          staff_member_id: string;
          starts_on: string | null;
          status: Database["public"]["Enums"]["record_status"];
          team_season_id: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          display_order?: number;
          ends_on?: string | null;
          id?: string;
          role_key: string;
          staff_member_id: string;
          starts_on?: string | null;
          status?: Database["public"]["Enums"]["record_status"];
          team_season_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          display_order?: number;
          ends_on?: string | null;
          id?: string;
          role_key?: string;
          staff_member_id?: string;
          starts_on?: string | null;
          status?: Database["public"]["Enums"]["record_status"];
          team_season_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "team_staff_memberships_staff_member_id_fkey";
            columns: ["staff_member_id"];
            isOneToOne: false;
            referencedRelation: "staff_members";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "team_staff_memberships_team_season_id_fkey";
            columns: ["team_season_id"];
            isOneToOne: false;
            referencedRelation: "team_seasons";
            referencedColumns: ["id"];
          },
        ];
      };
      teams: {
        Row: {
          category: string;
          created_at: string;
          default_image_media_id: string | null;
          description: string | null;
          id: string;
          name: string;
          slug: string;
          status: Database["public"]["Enums"]["record_status"];
          updated_at: string;
        };
        Insert: {
          category: string;
          created_at?: string;
          default_image_media_id?: string | null;
          description?: string | null;
          id?: string;
          name: string;
          slug: string;
          status?: Database["public"]["Enums"]["record_status"];
          updated_at?: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          default_image_media_id?: string | null;
          description?: string | null;
          id?: string;
          name?: string;
          slug?: string;
          status?: Database["public"]["Enums"]["record_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "teams_default_image_media_id_fkey";
            columns: ["default_image_media_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          assigned_by: string | null;
          created_at: string;
          role_id: string;
          user_id: string;
        };
        Insert: {
          assigned_by?: string | null;
          created_at?: string;
          role_id: string;
          user_id: string;
        };
        Update: {
          assigned_by?: string | null;
          created_at?: string;
          role_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_roles_assigned_by_fkey";
            columns: ["assigned_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_roles_role_id_fkey";
            columns: ["role_id"];
            isOneToOne: false;
            referencedRelation: "roles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_roles_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      venues: {
        Row: {
          address_line: string | null;
          city: string | null;
          created_at: string;
          id: string;
          latitude: number | null;
          longitude: number | null;
          name: string;
          postal_code: string | null;
          slug: string;
          status: Database["public"]["Enums"]["record_status"];
          updated_at: string;
        };
        Insert: {
          address_line?: string | null;
          city?: string | null;
          created_at?: string;
          id?: string;
          latitude?: number | null;
          longitude?: number | null;
          name: string;
          postal_code?: string | null;
          slug: string;
          status?: Database["public"]["Enums"]["record_status"];
          updated_at?: string;
        };
        Update: {
          address_line?: string | null;
          city?: string | null;
          created_at?: string;
          id?: string;
          latitude?: number | null;
          longitude?: number | null;
          name?: string;
          postal_code?: string | null;
          slug?: string;
          status?: Database["public"]["Enums"]["record_status"];
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_create_homepage_draft: { Args: Record<PropertyKey, never>; Returns: string };
      admin_publish_homepage_draft: {
        Args: { p_confirmation: string; p_version_id: string };
        Returns: boolean;
      };
      admin_restore_homepage_version: { Args: { p_version_id: string }; Returns: string };
      admin_save_homepage_draft: {
        Args: {
          p_cta_href: "/klub" | "/zapasy" | "/kontakt" | "/tym/a-tym";
          p_cta_label: string;
          p_desktop_media_id: string | null;
          p_eyebrow: string;
          p_lead: string;
          p_mobile_media_id: string | null;
          p_title: string;
          p_version_id: string;
        };
        Returns: boolean;
      };
      admin_register_media_asset: {
        Args: {
          p_alt_text: string | null;
          p_height: number;
          p_id: string;
          p_object_path: string;
          p_original_filename: string;
          p_original_mime_type: string;
          p_original_object_path: string;
          p_rights_confirmed: boolean;
          p_rights_holder: string | null;
          p_rights_status: "unknown" | "approved" | "rejected";
          p_size_bytes: number;
          p_source_note: string | null;
          p_usage_target:
            "homepage_hero_desktop" | "homepage_hero_mobile" | "player_photo" | "partner_logo";
          p_width: number;
        };
        Returns: string;
      };
      admin_update_media_asset: {
        Args: {
          p_alt_text: string | null;
          p_media_id: string;
          p_rights_confirmed: boolean;
          p_rights_holder: string | null;
          p_rights_status: "unknown" | "approved" | "rejected";
          p_source_note: string | null;
        };
        Returns: boolean;
      };
      admin_archive_media_asset: { Args: { p_media_id: string }; Returns: boolean };
      admin_hard_delete_record: {
        Args: { p_confirmation: string; p_resource_id: string; p_resource_type: string };
        Returns: boolean;
      };
      admin_create_match_for_edition: {
        Args: {
          p_away_score: number | null;
          p_club_side: Database["public"]["Enums"]["club_side"];
          p_competition_edition_id: string;
          p_home_score: number | null;
          p_is_public: boolean;
          p_kickoff_at_local: string;
          p_opponent_id: string;
          p_public_note: string | null;
          p_slug: string;
          p_status: Database["public"]["Enums"]["match_status"];
          p_team_season_id: string;
        };
        Returns: string;
      };
      admin_set_match_archived: {
        Args: { p_is_archived: boolean; p_match_id: string };
        Returns: string;
      };
      admin_set_user_role: {
        Args: { p_assign: boolean; p_role_key: string; p_user_id: string };
        Returns: boolean;
      };
      admin_set_profile_active: {
        Args: { p_is_active: boolean; p_user_id: string };
        Returns: boolean;
      };
      admin_create_match: {
        Args: {
          p_away_score: number | null;
          p_club_side: Database["public"]["Enums"]["club_side"];
          p_home_score: number | null;
          p_kickoff_at_local: string;
          p_opponent_id: string;
          p_public_note: string | null;
          p_slug: string;
          p_status: Database["public"]["Enums"]["match_status"];
        };
        Returns: string;
      };
      admin_create_roster_player: {
        Args: {
          p_display_name: string;
          p_display_order: number;
          p_first_name: string;
          p_is_captain: boolean;
          p_jersey_number: number | null;
          p_last_name: string;
          p_position: Database["public"]["Enums"]["player_position"];
          p_slug: string;
          p_team_season_id: string;
        };
        Returns: string;
      };
      admin_update_match: {
        Args: {
          p_away_score: number | null;
          p_home_score: number | null;
          p_is_public: boolean;
          p_kickoff_at_local: string;
          p_match_id: string;
          p_public_note: string | null;
          p_status: Database["public"]["Enums"]["match_status"];
        };
        Returns: string;
      };
      admin_update_roster_membership: {
        Args: {
          p_display_name: string;
          p_display_order: number;
          p_is_active: boolean;
          p_is_captain: boolean;
          p_jersey_number: number | null;
          p_membership_id: string;
          p_position: Database["public"]["Enums"]["player_position"];
        };
        Returns: string;
      };
      admin_update_roster_membership_with_media: {
        Args: {
          p_display_name: string;
          p_display_order: number;
          p_is_active: boolean;
          p_is_captain: boolean;
          p_jersey_number: number | null;
          p_membership_id: string;
          p_photo_media_id: string | null;
          p_position: Database["public"]["Enums"]["player_position"];
        };
        Returns: string;
      };
      clone_standing_snapshot: { Args: { p_snapshot_id: string }; Returns: string };
      admin_create_initial_standing_snapshot: {
        Args: { p_competition_edition_id: string };
        Returns: string;
      };
      get_public_matches: {
        Args: {
          p_competition_edition_id?: string | null;
          p_from?: string | null;
          p_match_slug?: string | null;
          p_offset?: number;
          p_page_size?: number;
          p_sort_direction?: string;
          p_status?: Database["public"]["Enums"]["match_status"] | null;
          p_team_season_id?: string | null;
          p_to?: string | null;
        };
        Returns: Json;
      };
      is_valid_slug: { Args: { value: string }; Returns: boolean };
      publish_standing_snapshot: { Args: { p_snapshot_id: string }; Returns: undefined };
    };
    Enums: {
      club_side: "home" | "away";
      match_status: "scheduled" | "postponed" | "cancelled" | "played" | "abandoned";
      player_position: "goalkeeper" | "defender" | "midfielder" | "forward";
      publication_status: "draft" | "published" | "archived";
      record_status: "active" | "inactive" | "archived";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      club_side: ["home", "away"],
      match_status: ["scheduled", "postponed", "cancelled", "played", "abandoned"],
      player_position: ["goalkeeper", "defender", "midfielder", "forward"],
      publication_status: ["draft", "published", "archived"],
      record_status: ["active", "inactive", "archived"],
    },
  },
} as const;
