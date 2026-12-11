export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      assinaturas: {
        Row: {
          barbearia_id: string
          confirmada_em: string | null
          criado_em: string
          id: string
          nome: string
          plano: string
          status: string
          valor_mensal: number
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          barbearia_id: string
          confirmada_em?: string | null
          criado_em?: string
          id?: string
          nome: string
          plano: string
          status?: string
          valor_mensal: number
          whatsapp: string
        }
        Update: {
          barbearia_id?: string
          confirmada_em?: string | null
          criado_em?: string
          id?: string
          nome?: string
          plano?: string
          status?: string
          valor_mensal?: number
          whatsapp?: string
        }
        Relationships: [
          {
            foreignKeyName: "assinaturas_barbearia_id_fkey"
            columns: ["barbearia_id"]
            isOneToOne: false
            referencedRelation: "barbearias"
            referencedColumns: ["id"]
          },
        ]
      }
      barbearias: {
        Row: {
          criado_em: string
          fila_aberta: boolean
          id: string
          mensagem_pagamento: string
          minutos_por_cliente: number
          nome: string
          owner_id: string
          personalizacao: NonNullable<Json>
          slug: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          fila_aberta?: boolean
          id?: string
          mensagem_pagamento?: string
          minutos_por_cliente?: number
          nome?: string
          owner_id: string
          personalizacao?: NonNullable<Json>
          slug: string
        }
        Update: {
          criado_em?: string
          fila_aberta?: boolean
          id?: string
          mensagem_pagamento?: string
          minutos_por_cliente?: number
          nome?: string
          owner_id?: string
          personalizacao?: NonNullable<Json>
          slug?: string
        }
        Relationships: []
      }
      contas: {
        Row: {
          amount: number
          created_at: string
          due_date: string
          id: string
          name: string
          pago_em: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          due_date: string
          id?: string
          name: string
          pago_em?: string | null
          status?: string
          user_id?: string
        }
        Update: {
          amount?: number
          created_at?: string
          due_date?: string
          id?: string
          name?: string
          pago_em?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      fila: {
        Row: {
          agendado_em: string | null
          avisado_proximo_em: string | null
          avisado_vez_em: string | null
          barbearia_id: string
          concluido_em: string | null
          criado_em: string
          funcionario_id: string | null
          id: string
          lancamento_excluido: boolean
          nome: string
          servico: string | null
          status: string
          token: string
          valor_atendimento: number | null
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          agendado_em?: string | null
          avisado_proximo_em?: string | null
          avisado_vez_em?: string | null
          barbearia_id: string
          concluido_em?: string | null
          criado_em?: string
          funcionario_id?: string | null
          id?: string
          lancamento_excluido?: boolean
          nome: string
          servico?: string | null
          status?: string
          token?: string
          valor_atendimento?: number | null
          whatsapp: string
        }
        Update: {
          agendado_em?: string | null
          avisado_proximo_em?: string | null
          avisado_vez_em?: string | null
          barbearia_id?: string
          concluido_em?: string | null
          criado_em?: string
          funcionario_id?: string | null
          id?: string
          lancamento_excluido?: boolean
          nome?: string
          servico?: string | null
          status?: string
          token?: string
          valor_atendimento?: number | null
          whatsapp?: string
        }
        Relationships: [
          {
            foreignKeyName: "fila_barbearia_id_fkey"
            columns: ["barbearia_id"]
            isOneToOne: false
            referencedRelation: "barbearias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fila_funcionario_id_fkey"
            columns: ["funcionario_id"]
            isOneToOne: false
            referencedRelation: "funcionarios"
            referencedColumns: ["id"]
          },
        ]
      }
      funcionarios: {
        Row: {
          clients: number
          comissao_pct: number
          commission: string
          cpf: string
          created_at: string
          email: string
          id: string
          name: string
          online: boolean
          phone: string
          rating: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          clients?: number
          comissao_pct?: number
          commission?: string
          cpf?: string
          created_at?: string
          email: string
          id?: string
          name: string
          online?: boolean
          phone?: string
          rating?: string
          role?: string
          user_id?: string
        }
        Update: {
          clients?: number
          comissao_pct?: number
          commission?: string
          cpf?: string
          created_at?: string
          email?: string
          id?: string
          name?: string
          online?: boolean
          phone?: string
          rating?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      lancamentos_funcionarios: {
        Row: {
          created_at: string
          data: string
          descricao: string | null
          funcionario_id: string
          id: string
          tipo: string
          user_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: string
          descricao?: string | null
          funcionario_id: string
          id?: string
          tipo: string
          user_id?: string
          valor: number
        }
        Update: {
          created_at?: string
          data?: string
          descricao?: string | null
          funcionario_id?: string
          id?: string
          tipo?: string
          user_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "lancamentos_funcionarios_funcionario_id_fkey"
            columns: ["funcionario_id"]
            isOneToOne: false
            referencedRelation: "funcionarios"
            referencedColumns: ["id"]
          },
        ]
      }
      pagamentos_funcionarios: {
        Row: {
          created_at: string
          funcionario_id: string | null
          funcionario_nome: string
          id: string
          pago_em: string
          tipo: string
          user_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          funcionario_id?: string | null
          funcionario_nome: string
          id?: string
          pago_em?: string
          tipo?: string
          user_id?: string
          valor: number
        }
        Update: {
          created_at?: string
          funcionario_id?: string | null
          funcionario_nome?: string
          id?: string
          pago_em?: string
          tipo?: string
          user_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "pagamentos_funcionarios_funcionario_id_fkey"
            columns: ["funcionario_id"]
            isOneToOne: false
            referencedRelation: "funcionarios"
            referencedColumns: ["id"]
          },
        ]
      }
      push_inscricoes: {
        Row: {
          auth: string
          criado_em: string
          endpoint: string
          fila_id: string
          id: string
          p256dh: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          criado_em?: string
          endpoint: string
          fila_id: string
          id?: string
          p256dh: string
        }
        Update: {
          auth?: string
          criado_em?: string
          endpoint?: string
          fila_id?: string
          id?: string
          p256dh?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_inscricoes_fila_id_fkey"
            columns: ["fila_id"]
            isOneToOne: false
            referencedRelation: "fila"
            referencedColumns: ["id"]
          },
        ]
      }
      servicos: {
        Row: {
          category: string
          color: string
          created_at: string
          duration_min: number
          id: string
          image_url: string | null
          name: string
          price: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          color?: string
          created_at?: string
          duration_min?: number
          id?: string
          image_url?: string | null
          name: string
          price?: number
          user_id?: string
        }
        Update: {
          category?: string
          color?: string
          created_at?: string
          duration_min?: number
          id?: string
          image_url?: string | null
          name?: string
          price?: number
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      assinar_plano: {
        Args: {
          _nome: string
          _plano: string
          _slug: string
          _whatsapp: string
        }
        Returns: Json
      }
      concluir_atendimento: {
        Args: { _id: string; _valor: number }
        Returns: boolean
      }
      entrar_fila:
        | {
            Args: { _nome: string; _slug: string; _whatsapp: string }
            Returns: Json
          }
        | {
            Args: {
              _nome: string
              _servico: string
              _slug: string
              _whatsapp: string
            }
            Returns: Json
          }
      fila_agendamento_cliente: {
        Args: { _id: string; _slug: string; _token: string }
        Returns: Json
      }
      fila_cliente: {
        Args: { _id: string; _slug: string; _token: string }
        Returns: boolean
      }
      fila_publica: { Args: { _slug: string }; Returns: Json }
      horarios_fila: { Args: { _dia: string; _slug: string }; Returns: Json }
      minha_barbearia: {
        Args: Record<PropertyKey, never>
        Returns: {
          criado_em: string
          fila_aberta: boolean
          id: string
          mensagem_pagamento: string
          minutos_por_cliente: number
          nome: string
          owner_id: string
          personalizacao: NonNullable<Json>
          slug: string
        }
        SetofOptions: {
          from: "*"
          to: "barbearias"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      personalizacao_fila: { Args: { _slug: string }; Returns: Json }
      registrar_push: {
        Args: {
          _auth: string
          _endpoint: string
          _id: string
          _p256dh: string
          _token: string
        }
        Returns: undefined
      }
      reservar_aviso_fila: {
        Args: { _barbearia_id: string; _evento: string }
        Returns: Json
      }
      reservar_fila:
        | {
            Args: {
              _inicio: string
              _nome: string
              _slug: string
              _whatsapp: string
            }
            Returns: Json
          }
        | {
            Args: {
              _inicio: string
              _nome: string
              _servico: string
              _slug: string
              _whatsapp: string
            }
            Returns: Json
          }
      sair_fila: { Args: { _id: string; _token: string }; Returns: undefined }
      servicos_fila: {
        Args: { _slug: string }
        Returns: {
          category: string
          duration_min: number
          name: string
          price: number
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
