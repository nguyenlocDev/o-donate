import pool from "../configs/database";
import funcService from "./func.js";
const queryService = {
  execQueryList: async (query: string, params: any[]): Promise<any[]> => {
    try {
      const { rows } = await pool.query(query, params);

      return funcService.toCamelCase(rows);
    } catch (error: unknown) {
      return [];
    }
  },

  execQueryCnt: async (query: string, params: any[]): Promise<number> => {
    try {
      const { rows } = await pool.query(query, params);

      return parseInt(rows[0]?.cnt) ?? 0;
    } catch (error: unknown) {
      return 0;
    }
  },

  execQuery: async (query: string, params: any[]): Promise<object> => {
    try {
      const { rows } = await pool.query(query, params);
      return funcService.toCamelCase(rows[0]);
    } catch (error) {
      throw error;
    }
  },
};

export default queryService;
