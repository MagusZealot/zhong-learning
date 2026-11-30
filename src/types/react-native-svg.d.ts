declare module "react-native-svg" {
  import * as React from "react";
  import type { StyleProp, ViewStyle } from "react-native";

  export type SvgProps = {
    width?: number | string;
    height?: number | string;
    viewBox?: string;
    style?: StyleProp<ViewStyle>;
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    opacity?: number;
    children?: React.ReactNode;
  } & React.SVGProps<SVGSVGElement>;

  export type PathProps = {
    d?: string;
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    style?: StyleProp<ViewStyle>;
    opacity?: number;
    children?: React.ReactNode;
  } & React.SVGProps<SVGPathElement>;

  export type CircleProps = {
    cx?: number;
    cy?: number;
    r?: number;
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    style?: StyleProp<ViewStyle>;
    children?: React.ReactNode;
  } & React.SVGProps<SVGCircleElement>;

  export type GProps = {
    children?: React.ReactNode;
    style?: StyleProp<ViewStyle>;
  } & React.SVGProps<SVGGElement>;

  export type DefsProps = {
    children?: React.ReactNode;
  };

  export class Svg extends React.Component<SvgProps> {}
  export class Path extends React.Component<PathProps> {}
  export class Circle extends React.Component<CircleProps> {}
  export class G extends React.Component<GProps> {}
  export type UseProps = {
    href?: string;
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    opacity?: number;
    strokeDasharray?: string | number;
    strokeDashoffset?: number;
    style?: StyleProp<ViewStyle>;
    children?: React.ReactNode;
  } & React.SVGProps<SVGUseElement>;

  export class Defs extends React.Component<DefsProps> {}
  export class Use extends React.Component<UseProps> {}
  export class LinearGradient extends React.Component<{
    children?: React.ReactNode;
  }> {}
  export class Stop extends React.Component<{
    offset?: string;
    stopColor?: string;
  }> {}
  export function createElement(...args: unknown[]): unknown;
}
