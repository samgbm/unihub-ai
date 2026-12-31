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
      university: Table<{
        university_id: number;
        code: string;
        name: string;
        email_domain: string;
      }>;
      faculty: Table<{
        faculty_id: number;
        university_id: number;
        code: string;
        letter_code: string | null;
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
          user_id: string | null;
          is_public: boolean;
          is_dummy: boolean;
          created_at: string;
        },
        "person_id" | "phone_number" | "avatar_url" | "user_id" | "is_public" | "is_dummy" | "created_at"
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
          title: string;
          kind: string;
          url: string | null;
          is_private: boolean;
          created_at: string;
        },
        "media_id" | "title" | "kind" | "url" | "is_private" | "created_at"
      >;
      unmask_requests: Table<
        {
          request_id: string;
          requester_id: string;
          target_person_id: string;
          status: string;
          rel_type_id: number;
          message: string;
          created_at: string;
          decided_at: string | null;
        },
        "request_id" | "status" | "message" | "created_at" | "decided_at"
      >;
      credit_usage: Table<{
        person_id: string;
        used_on: string;
        used: number;
      }>;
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
          university_code: string | null;
          is_dummy: boolean | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      my_account: { Args: never; Returns: Json };
      my_connections: { Args: never; Returns: Json };
      save_profile: {
        Args: {
          p_first_name: string;
          p_last_name: string;
          p_phone: string;
          p_is_public: boolean;
          p_faculty_code: string;
          p_academic_status: string;
          p_enrollment_year: number;
          p_bio: string;
          p_skills: string[];
          p_open_to_mentor: boolean;
          p_links: Json;
        };
        Returns: undefined;
      };
      request_unmask: {
        Args: { p_target: string; p_purpose: string; p_message: string };
        Returns: Json;
      };
      respond_unmask: { Args: { p_request: string; p_approve: boolean }; Returns: Json };
      withdraw_unmask: { Args: { p_request: string }; Returns: undefined };
      unmasked_contact: { Args: { p_person: string }; Returns: Json };
      add_media: {
        Args: { p_media_id: string; p_type: string; p_title: string };
        Returns: string[];
      };
      caption_media: { Args: { p_media_id: string; p_title: string }; Returns: undefined };
      remove_media: { Args: { p_media_id: string }; Returns: undefined };
      delete_account: { Args: never; Returns: undefined };
      can_sign_in: { Args: { p_email: string }; Returns: boolean };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
