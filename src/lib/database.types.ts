
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "items": {
                  Row: {
                    "created_at": string,"created_by": string | null,"description": string | null,"estimated_at": string | null,"estimated_by": string | null,"final_value": string | null,"id": string,"room_id": string,"round": number,"status": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string | null,"estimated_at"?: string | null,"estimated_by"?: string | null,"final_value"?: string | null,"id"?: string,"room_id": string,"round"?: number,"status"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string | null,"estimated_at"?: string | null,"estimated_by"?: string | null,"final_value"?: string | null,"id"?: string,"room_id"?: string,"round"?: number,"status"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "items_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "items_estimated_by_fkey"
      columns: ["estimated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "items_room_id_fkey"
      columns: ["room_id"]
isOneToOne: false
      referencedRelation: "rooms"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"created_at": string,"display_name": string,"id": string,"terms_accepted_at": string | null,"terms_version": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"created_at"?: string,"display_name": string,"id": string,"terms_accepted_at"?: string | null,"terms_version"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "avatar_url"?: string | null,"created_at"?: string,"display_name"?: string,"id"?: string,"terms_accepted_at"?: string | null,"terms_version"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"room_members": {
                  Row: {
                    "joined_at": string,"role": string,"room_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "joined_at"?: string,"role": string,"room_id": string,"user_id": string
                  }
                  Update: {
                    "joined_at"?: string,"role"?: string,"room_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "room_members_room_id_fkey"
      columns: ["room_id"]
isOneToOne: false
      referencedRelation: "rooms"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "room_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"rooms": {
                  Row: {
                    "active_item_id": string | null,"code": string,"created_at": string,"deck": string,"deck_suit": string,"host_id": string,"id": string,"name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active_item_id"?: string | null,"code": string,"created_at"?: string,"deck"?: string,"deck_suit"?: string,"host_id": string,"id"?: string,"name": string,"updated_at"?: string
                  }
                  Update: {
                    "active_item_id"?: string | null,"code"?: string,"created_at"?: string,"deck"?: string,"deck_suit"?: string,"host_id"?: string,"id"?: string,"name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "rooms_active_item_id_fkey"
      columns: ["active_item_id"]
isOneToOne: false
      referencedRelation: "items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rooms_host_id_fkey"
      columns: ["host_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"votes": {
                  Row: {
                    "created_at": string,"id": string,"item_id": string,"room_id": string,"round": number,"updated_at": string,"user_id": string | null,"value": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"item_id": string,"room_id": string,"round": number,"updated_at"?: string,"user_id"?: string | null,"value": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"item_id"?: string,"room_id"?: string,"round"?: number,"updated_at"?: string,"user_id"?: string | null,"value"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "votes_item_room_fkey"
      columns: ["item_id","room_id"]
isOneToOne: false
      referencedRelation: "items"
      referencedColumns: ["id","room_id"]
    },{
      foreignKeyName: "votes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_estimate":
{ Args: { "p_item_id": string,"p_value": string }; Returns: {
              "created_at": string,
"created_by": string | null,
"description": string | null,
"estimated_at": string | null,
"estimated_by": string | null,
"final_value": string | null,
"id": string,
"room_id": string,
"round": number,
"status": string,
"title": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "items"
        isOneToOne: true
        isSetofReturn: false
      } },
"accept_terms":
{ Args: { "p_version": string }; Returns: undefined
                           },
"cast_vote":
{ Args: { "p_item_id": string,"p_value": string }; Returns: {
              "created_at": string,
"id": string,
"item_id": string,
"room_id": string,
"round": number,
"updated_at": string,
"user_id": string | null,
"value": string
            }
                          SetofOptions: {
        from: "*"
        to: "votes"
        isOneToOne: true
        isSetofReturn: false
      } },
"create_item":
{ Args: { "p_description"?: string,"p_room_id": string,"p_title": string }; Returns: {
              "created_at": string,
"created_by": string | null,
"description": string | null,
"estimated_at": string | null,
"estimated_by": string | null,
"final_value": string | null,
"id": string,
"room_id": string,
"round": number,
"status": string,
"title": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "items"
        isOneToOne: true
        isSetofReturn: false
      } },
"create_room":
{ Args: { "p_deck"?: string,"p_name": string }; Returns: {
              "active_item_id": string | null,
"code": string,
"created_at": string,
"deck": string,
"deck_suit": string,
"host_id": string,
"id": string,
"name": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "rooms"
        isOneToOne: true
        isSetofReturn: false
      } },
"delete_item":
{ Args: { "p_item_id": string }; Returns: undefined
                           },
"delete_my_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"delete_room":
{ Args: { "p_room_id": string }; Returns: undefined
                           },
"export_my_data":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"get_item_rounds":
{ Args: { "p_item_id": string }; Returns: {
              "round": number,"user_id": string,"value": string,"vote_id": string
            }[]
                           },
"get_my_profile":
{ Args: Record<PropertyKey, never>; Returns: {
              "avatar_url": string,"created_at": string,"display_name": string,"id": string,"terms_accepted_at": string,"terms_version": string,"updated_at": string
            }[]
                           },
"get_my_rooms":
{ Args: Record<PropertyKey, never>; Returns: {
              "active_item_id": string,"code": string,"created_at": string,"deck": string,"deck_suit": string,"estimated_count": number,"host_id": string,"id": string,"item_count": number,"joined_at": string,"last_activity_at": string,"name": string,"role": string
            }[]
                           },
"get_round_votes":
{ Args: { "p_item_id": string,"p_round": number }; Returns: {
              "user_id": string,"value": string,"vote_id": string
            }[]
                           },
"join_room":
{ Args: { "p_code": string }; Returns: {
              "active_item_id": string | null,
"code": string,
"created_at": string,
"deck": string,
"deck_suit": string,
"host_id": string,
"id": string,
"name": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "rooms"
        isOneToOne: true
        isSetofReturn: false
      } },
"leave_room":
{ Args: { "p_room_id": string }; Returns: undefined
                           },
"new_round":
{ Args: { "p_item_id": string }; Returns: {
              "created_at": string,
"created_by": string | null,
"description": string | null,
"estimated_at": string | null,
"estimated_by": string | null,
"final_value": string | null,
"id": string,
"room_id": string,
"round": number,
"status": string,
"title": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "items"
        isOneToOne: true
        isSetofReturn: false
      } },
"postpone_item":
{ Args: { "p_item_id": string }; Returns: {
              "created_at": string,
"created_by": string | null,
"description": string | null,
"estimated_at": string | null,
"estimated_by": string | null,
"final_value": string | null,
"id": string,
"room_id": string,
"round": number,
"status": string,
"title": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "items"
        isOneToOne: true
        isSetofReturn: false
      } },
"remove_member":
{ Args: { "p_room_id": string,"p_user_id": string }; Returns: undefined
                           },
"reveal_item":
{ Args: { "p_item_id": string }; Returns: {
              "created_at": string,
"created_by": string | null,
"description": string | null,
"estimated_at": string | null,
"estimated_by": string | null,
"final_value": string | null,
"id": string,
"room_id": string,
"round": number,
"status": string,
"title": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "items"
        isOneToOne: true
        isSetofReturn: false
      } },
"start_item":
{ Args: { "p_item_id": string }; Returns: {
              "created_at": string,
"created_by": string | null,
"description": string | null,
"estimated_at": string | null,
"estimated_by": string | null,
"final_value": string | null,
"id": string,
"room_id": string,
"round": number,
"status": string,
"title": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "items"
        isOneToOne: true
        isSetofReturn: false
      } },
"transfer_host":
{ Args: { "p_new_host_id": string,"p_room_id": string }; Returns: undefined
                           },
"update_item":
{ Args: { "p_description"?: string,"p_item_id": string,"p_title": string }; Returns: {
              "created_at": string,
"created_by": string | null,
"description": string | null,
"estimated_at": string | null,
"estimated_by": string | null,
"final_value": string | null,
"id": string,
"room_id": string,
"round": number,
"status": string,
"title": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "items"
        isOneToOne: true
        isSetofReturn: false
      } },
"update_my_profile":
{ Args: { "p_display_name": string }; Returns: undefined
                           },
"update_room":
{ Args: { "p_deck"?: string,"p_name": string,"p_room_id": string }; Returns: {
              "active_item_id": string | null,
"code": string,
"created_at": string,
"deck": string,
"deck_suit": string,
"host_id": string,
"id": string,
"name": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "rooms"
        isOneToOne: true
        isSetofReturn: false
      } }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
