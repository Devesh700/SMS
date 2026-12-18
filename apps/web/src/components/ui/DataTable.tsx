import React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TablePagination,
  Box,
  Skeleton,
} from "@mui/material";
import { EmptyState } from "./EmptyState";

export interface Column<T> {
  id: keyof T | string;
  label: string;
  minWidth?: number;
  align?: "right" | "left" | "center";
  format?: (value: any, row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  loading?: boolean;
  emptyTitle?: string;
  emptyMessage?: string;
  emptyIcon?: React.ReactElement;
  emptyActionLabel?: string;
  emptyActionText?: string;
  onEmptyAction?: () => void;
  page?: number;
  rowsPerPage?: number;
  totalCount?: number;
  onPageChange?: (page: number) => void;
  onRowsPerPageChange?: (rowsPerPage: number) => void;
}

export function DataTable<T extends { id: string | number }>({
  columns,
  data,
  loading = false,
  emptyTitle,
  emptyMessage = "No records registered in this view.",
  emptyIcon,
  emptyActionLabel,
  emptyActionText,
  onEmptyAction,
  page = 0,
  rowsPerPage = 10,
  totalCount,
  onPageChange,
  onRowsPerPageChange,
}: DataTableProps<T>) {
  if (loading) {
    return (
      <Paper sx={{ width: "100%", overflow: "hidden", borderRadius: 2, border: "1px solid #e2e8f0" }}>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ backgroundColor: "#f8fafc" }}>
                {columns.map((col) => (
                  <TableCell key={String(col.id)} style={{ minWidth: col.minWidth, fontWeight: 700 }}>
                    <Skeleton variant="text" width={80} height={24} />
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {[1, 2, 3, 4, 5].map((rowIdx) => (
                <TableRow key={rowIdx}>
                  {columns.map((col) => (
                    <TableCell key={String(col.id)}>
                      <Skeleton variant="rectangular" height={20} sx={{ borderRadius: 1 }} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    );
  }

  if (!Array.isArray(data) || data.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyMessage}
        icon={emptyIcon}
        actionLabel={emptyActionText || emptyActionLabel}
        onAction={onEmptyAction}
      />
    );
  }

  return (
    <Paper sx={{ width: "100%", overflow: "hidden", borderRadius: 2, border: "1px solid #e2e8f0" }}>
      <TableContainer sx={{ maxHeight: 540 }}>
        <Table stickyHeader size="small">
          <TableHead>
            <TableRow>
              {columns.map((column) => (
                <TableCell
                  key={String(column.id)}
                  align={column.align || "left"}
                  style={{ minWidth: column.minWidth, fontWeight: 700, backgroundColor: "#f8fafc", color: "#0f172a" }}
                >
                  {column.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {data.map((row) => (
              <TableRow hover tabIndex={-1} key={row.id}>
                {columns.map((column) => {
                  const value = (row as any)[column.id];
                  return (
                    <TableCell key={String(column.id)} align={column.align || "left"}>
                      {column.format ? column.format(value, row) : value ?? "-"}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      {totalCount !== undefined && onPageChange && (
        <TablePagination
          rowsPerPageOptions={[5, 10, 25, 50]}
          component="div"
          count={totalCount}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={(_, newPage) => onPageChange(newPage)}
          onRowsPerPageChange={(e) => onRowsPerPageChange && onRowsPerPageChange(parseInt(e.target.value, 10))}
        />
      )}
    </Paper>
  );
}
