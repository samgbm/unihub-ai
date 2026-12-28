// Mirrors supabase/migrations in the format of
// `supabase gen types typescript`. Regenerate after every schema change.

type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Table<Row, Optional extends keyof Row = never> = {
  Row: Row;
  Insert: Omit<Row, Optional> & Partial<Pick<Row, Optional>>;
  Update: Partial<Row>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      faculty: Table<{
        faculty_id: number;
        code: string;
        letter_code: string;
        name: string;
      }>;
      relationship_type: Table<{
        rel_type_id: number;
        code: string;
        description: string;
      }>;
      social_platform: Table<{
        platform_id: number;
        code: string;
        name: string;
        base_url: string;
      }>;
      person: Table<
        {
          person_id: string;
          first_name: string;
          last_name: string;
          email: string;
          phone_number: string | null;
          avatar_url: string | null;
          created_at: string;
        },
        "person_id" | "phone_number" | "avatar_url" | "created_at"
      >;
      student_profile: Table<
        {
          person_id: string;
          faculty_id: number;
          academic_status: string;
          enrollment_year: number;
          bio: string;
          skills: string[];
          open_to_mentor: boolean;
          is_featured: boolean;
        },
        "academic_status" | "bio" | "skills" | "open_to_mentor" | "is_featured"
      >;
      person_relationship: Table<
        {
          person_a_id: string;
          person_b_id: string;
          rel_type_id: number;
          created_at: string;
        },
        "created_at"
      >;
      person_social_link: Table<{
        person_id: string;
        platform_id: number;
        handle: string;
      }>;
      person_media: Table<
        {
          media_id: string;
          person_id: string;
          media_type: string;
          url: string;
          is_private: boolean;
          created_at: string;
        },
        "media_id" | "is_private" | "created_at"
      >;
      unmask_requests: Table<
        {
          request_id: string;
          requester_id: string;
          target_person_id: string;
          status: string;
          created_at: string;
        },
        "request_id" | "status" | "created_at"
      >;
    };
    Views: {
      // Postgres reports every view column as nullable.
      v_directory_masked: {
        Row: {
          person_id: string | null;
          first_name: string | null;
          last_name: string | null;
          faculty_code: string | null;
          faculty_name: string | null;
          academic_status: string | null;
          enrollment_year: number | null;
          bio: string | null;
          skills: string[] | null;
          open_to_mentor: boolean | null;
          is_featured: boolean | null;
          avatar_url: string | null;
          masked_email: string | null;
          masked_phone: string | null;
          is_unmasked: boolean | null;
          search_text: string | null;
          relationships: Json | null;
          social_links: Json | null;
          locked_media: string[] | null;
        };
        Relationships: [];
      };
    };
    Functions: Record<never, never>;
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
